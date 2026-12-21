/**
 * Long animation frames sent to Honeycomb, and what was on screen during them (#636): why a
 * frame was slow, not only that it was. Bounded, as each span costs: only frames of at least
 * MIN_MS, the longest of each WINDOW_MS, at most MOST a page. The INP span gets the longest
 * frame of its interaction as `inp.loaf.*`, at no extra span.
 */

import { partsWithin, timedWithin } from '../util/frameLedger';
import { type ScreenNames, screenNames } from '../util/screenNames';
import type { Attributes } from './attributes';
import {
  frameAttributes,
  type FrameParts,
  type LongFrame,
  namesAttributes,
  partsAttributes,
} from './longFrames';

/** Frames shorter than this are not sent: Chrome reports from 50 ms, and those are common. */
export const MIN_MS = 100;
/**
 * Frames longer than this are not frames the reader sat through: a tab put to sleep reports the
 * whole sleep as one frame (one came in at 89 minutes, #1196). Not sent, nor named for an INP.
 */
export const MAX_MS = 60_000;
/** One frame, the longest, from each stretch this long that has any. */
export const WINDOW_MS = 5000;
/** At most this many frame spans a page load. */
export const MOST = 20;
/** Frames whose screen state is kept for the INP span to find: the last few seconds' worth. */
const NOTES = 64;

/** The slice of an OpenTelemetry tracer used here; the real one satisfies it. */
export interface SpanStarter {
  startSpan(
    name: string,
    options: { startTime: number; attributes: Attributes },
  ): { end(endTime: number): void };
}

export interface LongFramesOptions {
  readonly tracer: SpanStarter;
  /** The page's origin: only scripts from it are named by URL. */
  readonly origin: string;
  /** What is on screen now. */
  readonly names: () => ScreenNames;
  /** Where the time from `from` to `to` went, by the parts timed in the frame ledger (#1196). */
  readonly parts: (from: number, to: number) => FrameParts;
  /** Run `run` in `ms`: `setTimeout`, in the page. */
  readonly later: (run: () => void, ms: number) => void;
}

function longest(frames: readonly LongFrame[]): LongFrame | undefined {
  return frames.reduce<LongFrame | undefined>(
    (worst, frame) => (worst === undefined || frame.duration > worst.duration ? frame : worst),
    undefined,
  );
}

function isLongFrame(entry: unknown): entry is LongFrame {
  return (
    typeof entry === 'object' && entry !== null && 'scripts' in entry && 'renderStart' in entry
  );
}

/** The long frames web-vitals found in an INP interaction; none from any other metric. */
export function inpFrames(vital: unknown): LongFrame[] {
  if (typeof vital !== 'object' || vital === null || !('attribution' in vital)) return [];
  const { attribution } = vital;
  if (typeof attribution !== 'object' || attribution === null) return [];
  if (!('longAnimationFrameEntries' in attribution)) return [];
  const entries = attribution.longAnimationFrameEntries;
  return Array.isArray(entries) ? entries.filter(isLongFrame) : [];
}

/** What was noted of a long frame as it was reported. */
interface Note {
  readonly names: ScreenNames;
  readonly parts: FrameParts;
  readonly when: 'frame' | 'observer';
}

export class LongFrames {
  readonly #options: LongFramesOptions;
  /** What was on screen in each recent long frame, and where its time went, by its start. */
  readonly #notes = new Map<number, Note>();
  #worst: { readonly frame: LongFrame; readonly note: Note } | null = null;
  #sent = 0;

  constructor(options: LongFramesOptions) {
    this.#options = options;
  }

  /** Frames the observer reports, soon after each ends: the screen is as it was then. */
  readonly observed = (frames: readonly LongFrame[], since = 0): void => {
    for (const frame of frames) {
      const note: Note = {
        // Buffered startup frames predate the observer's screen snapshot.
        when: frame.startTime < since ? 'observer' : 'frame',
        names: this.#options.names(),
        // Read now, while the ledger still holds the frame: it keeps only the last seconds.
        parts: this.#options.parts(frame.startTime, frame.startTime + frame.duration),
      };
      this.#notes.set(frame.startTime, note);
      if (this.#notes.size > NOTES) this.#notes.delete(this.#notes.keys().next().value ?? 0);
      if (frame.duration < MIN_MS || frame.duration > MAX_MS || this.#sent >= MOST) continue;
      if (this.#worst === null) this.#options.later(this.#send, WINDOW_MS);
      if (this.#worst === null || frame.duration > this.#worst.frame.duration) {
        this.#worst = { frame, note };
      }
    }
  };

  /** For the INP span: its longest frame, and what was on screen then. */
  inpAttributes(frames: readonly LongFrame[]): Attributes {
    const worst = longest(frames.filter(({ duration }) => duration <= MAX_MS));
    const noted = worst === undefined ? undefined : this.#notes.get(worst.startTime);
    return {
      'inp.loaf.count': frames.length,
      ...(worst === undefined ? {} : frameAttributes(worst, this.#options.origin, 'inp.loaf', 1)),
      ...namesAttributes(noted?.names ?? this.#options.names()),
      ...(noted === undefined ? {} : partsAttributes(noted.parts, 'inp.loaf')),
      // Web-vitals reports INP late, often as the page is hidden: say whether the names are
      // those of the interaction's frame or only those of the moment it was reported.
      'app.names.when': noted?.when ?? 'report',
    };
  }

  /** The SDK's INP hook: `webVitalsInstrumentationConfig.inp.applyCustomAttributes`. */
  readonly annotateInp = (
    vital: unknown,
    span: { setAttributes(a: Attributes): unknown },
  ): void => {
    span.setAttributes(this.inpAttributes(inpFrames(vital)));
  };

  readonly #send = (): void => {
    const worst = this.#worst;
    this.#worst = null;
    if (worst === null) return;
    this.#sent += 1;
    const { frame, note } = worst;
    const attributes = {
      ...frameAttributes(frame, this.#options.origin),
      ...namesAttributes(note.names),
      ...partsAttributes(note.parts),
      'app.names.when': note.when,
      'loaf.sent': this.#sent,
    };
    this.#options.tracer
      .startSpan('long-animation-frame', { startTime: frame.startTime, attributes })
      .end(frame.startTime + frame.duration);
  };
}

/** The slice of `PerformanceObserver` used here. */
export interface ObserverClass {
  readonly supportedEntryTypes: readonly string[];
  new (callback: (list: { getEntries(): readonly unknown[] }) => void): {
    observe(options: { type: string; buffered: boolean }): void;
  };
}

/** Starts reporting long frames to `frames`, where the browser has them; says whether it does. */
export function watchLongFrames(frames: LongFrames, Observer: ObserverClass | undefined): boolean {
  if (Observer?.supportedEntryTypes.includes('long-animation-frame') !== true) return false;
  const since = performance.now();
  new Observer((list) => {
    frames.observed(list.getEntries().filter(isLongFrame), since);
  }).observe({ type: 'long-animation-frame', buffered: true });
  return true;
}

/** The slice of `window` the frames are watched from; the real one satisfies it. */
export interface FramePage {
  readonly location: { readonly origin: string };
  readonly PerformanceObserver?: ObserverClass;
  setTimeout(run: () => void, ms: number): unknown;
}

/** Sends `page`'s long frames as spans from `tracer`, with the globe's names as last placed. */
export function startLongFrames(tracer: SpanStarter, page: FramePage): LongFrames {
  const frames = new LongFrames({
    tracer,
    origin: page.location.origin,
    names: screenNames,
    parts: (from, to) => ({ parts: partsWithin(from, to), timed: timedWithin(from, to) }),
    later: (run, ms) => {
      page.setTimeout(run, ms);
    },
  });
  watchLongFrames(frames, page.PerformanceObserver);
  return frames;
}
