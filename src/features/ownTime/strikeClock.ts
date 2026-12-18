/**
 * The strike clock's panel (#1173): an impact in its own time, laid over the page. It says how
 * long before or after the strike the moment is, what was happening then and whose studies say
 * so, and plays the clock on the shared transport: Play and Pause, a slider over log time, and
 * the keys (Space, the arrows; #807). It keeps no globe of its own: it tells `onMoment` the
 * seconds since the strike, each frame it plays and each time it is moved.
 */

import type { ClockScale } from '../../deepTime/clockScale';
import { STRIKE_SCALE } from '../../deepTime/strikeClock';
import { DEFAULT_PACE, PACE_LABELS, PACES, type Pace } from '../../deepTime/playSpeed';
import { plainText } from '../../sources/cite';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { setText } from '../../util/pageWrites';
import { createTransport, type Transport } from '../../ui/transport';
import { framePacer } from './frames';
import { legendView, type LegendItem } from './legend';
import { createLinger, type Linger } from './linger';
import { lossView, type LossGauge, type LossView } from './lossGauge';
import { marksView } from './marks';
import { phaseAt, type EventPhase } from './phases';
import { proxyView, type ProxyChart, type ProxyView } from './proxyChart';
import './strikeClock.css';

/**
 * An extinction's dated window (#1228): when it began and ended, seconds since the clock's zero,
 * each end's uncertainty, and what dates it, in words.
 */
export interface DatedWindow {
  readonly from: number;
  readonly to: number;
  /** The uncertainty of each end, seconds: drawn fading out from the window. */
  readonly plusMinus: readonly [number, number];
  /** What it is and whose dates: "The extinction as dated at Meishan: …". */
  readonly says: string;
}

export interface StrikeClockOptions {
  readonly onTimeline?: boolean;
  /** What it is called: "Chicxulub, in its own time". */
  readonly title: string;
  readonly phases: readonly EventPhase[];
  /** How its slider runs: Chicxulub's log seconds unless said (#1191). */
  readonly scale?: ClockScale;
  /** Its extinction's dated window, drawn as a band on the slider, where one is dated (#1228). */
  readonly dated?: DatedWindow;
  /** What on the globe is drawn to illustrate, not measured, and what its colours are (#1226). */
  readonly drawn?: string;
  /** Its marks and colours on the globe, as a key (#1268). */
  readonly legend?: readonly LegendItem[];
  /** What its extinction took, as a gauge of the life left (#1223). */
  readonly loss?: LossGauge;
  /** Measured records, drawn above the slider on its scale (#1229). */
  readonly proxies?: readonly ProxyChart[];
  /** Its key moments, seconds since the event: play lingers there to be read (#1267). */
  readonly lingers?: readonly number[];
  /** The moment changed: `seconds` since the event. */
  onMoment(seconds: number): void;
  /** The reader closed it. */
  onClose(): void;
  /** Whether it closes as it plays to its end (#1218); else it waits there, to play again. */
  readonly closeAtEnd?: boolean;
}

export interface StrikeClock {
  readonly root: HTMLElement;
  /** Open it playing, at the approach or at `seconds` since the event (#1218). */
  open(seconds?: number): void;
  /** Close it, as the reader does. */
  close(): void;
  readonly isOpen: () => boolean;
}

/** The panel's parts: what it says, and its controls about the transport's. */
interface ClockView {
  readonly root: HTMLElement;
  readonly when: HTMLElement;
  /** Said while play lingers at a key moment (#1267). */
  readonly slowed: HTMLElement;
  /** Where play lingers: its key moments (#1267). */
  readonly linger: Linger;
  readonly phaseTitle: HTMLElement;
  readonly phaseText: HTMLElement;
  readonly sources: HTMLElement;
  readonly speed: HTMLSelectElement;
  readonly closeButton: HTMLButtonElement;
  readonly foldButton: HTMLButtonElement;
  readonly loss: LossView | null;
  readonly proxy: ProxyView | null;
}

/** Where the panel opens folded (#1243): a phone, where its words would cover the globe. */
const FOLDED_WIDTH = '(max-width: 600px)';

/**
 * Fold the panel's words away, or show them (#1243): folded, it keeps the moment, the phase's
 * title, the slider and the controls, so the globe it draws shows above it.
 */
function setFolded(view: ClockView, folded: boolean): void {
  if (folded) view.root.dataset['folded'] = '';
  else delete view.root.dataset['folded'];
  view.foldButton.setAttribute('aria-expanded', String(!folded));
  view.foldButton.textContent = folded ? 'More' : 'Less';
}

/** Open `view` folded on a phone, and fold or unfold it at a tap of its button (#1243). */
function foldable(view: ClockView, onTimeline: boolean): void {
  setFolded(view, onTimeline || matchMedia(FOLDED_WIDTH).matches);
  view.foldButton.addEventListener('click', () => {
    setFolded(view, !('folded' in view.root.dataset));
  });
}

/** The band on the slider where `dated` is, fading out over each end's uncertainty, and its words. */
function datedBand(scale: ClockScale, dated: DatedWindow | undefined): HTMLElement[] {
  if (dated === undefined) return [];
  const at = (seconds: number) => scale.positionAt(seconds) / scale.end;
  const [early, late] = dated.plusMinus;
  const from = at(dated.from - early);
  const to = at(dated.to + late);
  const span = Math.max(to - from, 1e-6);
  const band = element('span', {
    class: 'strike-clock-dated',
    title: plainText(dated.says),
  });
  band.style.left = `${String(100 * from)}%`;
  band.style.width = `${String(100 * span)}%`;
  band.style.setProperty('--in', String((at(dated.from) - from) / span));
  band.style.setProperty('--out', String((at(dated.to) - from) / span));
  return [
    element('div', { class: 'strike-clock-band', 'aria-hidden': 'true' }, band),
    element('p', { class: 'strike-clock-dated-says' }, ...citedText(dated.says)),
  ];
}

/** The panel round `transport`, called `title`, the marks of `scale` under the slider. */
function clockView(
  options: StrikeClockOptions,
  scale: ClockScale,
  transport: Transport,
): ClockView {
  const { title, onTimeline = false, dated, drawn, loss: gauge } = options;
  const { proxies = [], lingers = [], legend = [] } = options;
  const [band, says] = datedBand(scale, dated);
  const loss = gauge === undefined ? null : lossView(gauge);
  const proxy = proxyView(proxies, scale);
  const speed = element(
    'select',
    { class: 'strike-clock-speed', 'aria-label': 'Speed' },
    ...PACES.map((each) => element('option', { value: each }, PACE_LABELS[each])),
  );
  speed.value = DEFAULT_PACE;
  const marks = marksView(scale);
  const closeButton = element(
    'button',
    {
      type: 'button',
      class: 'strike-clock-close',
      'aria-label': onTimeline ? 'Return to deep time' : 'Close',
    },
    onTimeline ? 'Deep time' : '×',
  );
  const foldButton = element('button', { type: 'button', class: 'strike-clock-fold' }, 'Less');
  const view = {
    when: element('p', { class: 'strike-clock-when', 'aria-live': 'polite' }),
    slowed: element('p', { class: 'strike-clock-slowed', hidden: '' }, 'Slowed to read'),
    phaseTitle: element('h3', { class: 'strike-clock-phase' }),
    phaseText: element('p', { class: 'strike-clock-text' }),
    sources: element('p', { class: 'strike-clock-sources' }),
  };
  const root = element(
    'section',
    {
      class: 'strike-clock',
      role: onTimeline ? 'region' : 'dialog',
      'aria-label': title,
      hidden: '',
    },
    element('header', {}, element('h2', {}, title), foldButton, closeButton),
    // Below the header, what scrolls when the clock is taller than the room (#1677).
    element(
      'div',
      { class: 'strike-clock-body' },
      view.when,
      view.slowed,
      view.phaseTitle,
      view.phaseText,
      view.sources,
      ...(loss === null ? [] : [loss.root]),
      ...(proxy === null ? [] : [proxy.root]),
      element(
        'div',
        { class: 'strike-clock-track' },
        ...(band === undefined ? [] : [band]),
        transport.slider,
        marks,
      ),
      ...(says === undefined ? [] : [says]),
      element('p', { class: 'strike-clock-hint' }, scale.hint),
      ...[legendView(legend)].filter((each) => each !== null),
      ...(drawn === undefined
        ? []
        : [element('p', { class: 'strike-clock-drawn' }, ...citedText(drawn))]),
      element('div', { class: 'strike-clock-controls' }, transport.play, speed),
    ),
  );
  const linger = createLinger(lingers.map((seconds) => scale.positionAt(seconds)));
  const made = { root, speed, closeButton, foldButton, loss, proxy, linger, ...view };
  foldable(made, onTimeline);
  return made;
}

/**
 * Say the moment `seconds` since the strike, what was lost by then, and the phase then, with its
 * sources. Called every
 * frame while it plays: the phase's words and links are written only when the phase changes,
 * and the moment only when its words do (#1187).
 */
function showMoment(
  view: ClockView,
  scale: ClockScale,
  seconds: number,
  phase: EventPhase | undefined,
): void {
  setText(view.when, scale.text(seconds));
  view.loss?.at(seconds);
  view.proxy?.at(scale.positionAt(seconds) / scale.end);
  const shown = String(Math.round(seconds));
  if (view.root.dataset['seconds'] !== shown) view.root.dataset['seconds'] = shown;
  const id = phase?.id ?? '';
  if (view.root.dataset['phase'] === id) return;
  view.root.dataset['phase'] = id;
  setText(view.phaseTitle, phase?.title ?? '');
  view.phaseText.replaceChildren(...citedText(phase?.text ?? ''));
  view.sources.replaceChildren(
    ...(phase?.sources ?? []).flatMap((source, index) => [
      ...(index > 0 ? [' · '] : []),
      element('a', { href: source.url, target: '_blank', rel: 'noopener' }, source.name),
    ]),
  );
}

/** Say, or stop saying, that play has slowed to read (#1267): written only when it changes. */
function slowed(view: Pick<ClockView, 'slowed'>, now: boolean): void {
  if (view.slowed.hidden === now) view.slowed.hidden = !now;
}

/**
 * How far play moves from `position` in a frame `ms` after the last, at `pace`: by at most a
 * fifth of a second of play, so a hitch pauses it, never skips; at the scale's own pace there
 * (Chicxulub's slower over the approach, faster once the sky has cleared; #1187); lingering at
 * its key moments to be read, and saying so (#1267).
 */
function playedOn(
  view: Pick<ClockView, 'slowed' | 'linger'>,
  scale: ClockScale,
  [pace, ms, position]: readonly [Pace, number, number],
): number {
  const seconds = Math.min(0.2, ms / 1000);
  const { delta, lingering } = view.linger.step(
    position,
    scale.advance(pace, seconds, position),
    seconds,
  );
  slowed(view, lingering);
  return delta;
}

export function createStrikeClock(options: StrikeClockOptions): StrikeClock {
  const scale = options.scale ?? STRIKE_SCALE;
  let position = 0;
  let frame: (() => void) | null = null;
  const frames = framePacer();

  const transport = createTransport(
    {
      play: { className: 'strike-clock-play' },
      slider: {
        class: 'strike-clock-range',
        min: '0',
        max: String(scale.end),
        step: String(scale.step),
        'aria-label': scale.label,
      },
      over: true,
    },
    {
      onPlay(play) {
        (play ? start : stop)();
      },
      onSlide(value) {
        stop();
        moveTo(value);
      },
    },
  );
  const view = clockView(options, scale, transport);
  const { root, speed } = view;
  view.closeButton.addEventListener('click', close);
  transport.join(root);

  /** Show the moment at `next` on the slider, and tell whoever draws it. */
  function moveTo(next: number): void {
    position = Math.min(scale.end, Math.max(0, next));
    const seconds = scale.secondsAt(position);
    showMoment(view, scale, seconds, phaseAt(options.phases, seconds));
    transport.render(frame !== null, position);
    options.onMoment(seconds);
  }

  function tick(now: number): void {
    const gap = frames.gap(now);
    moveTo(position + playedOn(view, scale, [speed.value as Pace, gap, position]));
    if (position >= scale.end) {
      stop();
      if (options.closeAtEnd === true) close();
      return;
    }
    frame = frames.ask(tick);
  }

  function start(): void {
    if (frame !== null) return;
    if (position >= scale.end) position = 0;
    frames.reset();
    frame = frames.ask(tick);
    root.dataset['playing'] = 'true';
    transport.render(true, position);
  }

  function stop(): void {
    frames.stop();
    frame = null;
    root.dataset['playing'] = 'false';
    transport.render(false, position);
  }

  function close(): void {
    if (root.hidden === true) return;
    stop();
    root.hidden = true;
    options.onClose();
  }

  return {
    root,
    open(seconds) {
      root.hidden = false;
      moveTo(seconds === undefined ? 0 : scale.positionAt(seconds));
      start();
    },
    close,
    isOpen: () => root.hidden !== true,
  };
}

/** How long the offer to watch a strike in its own time stays, ms. */
export const OFFER_MS = 20_000;

export interface StrikeOffer {
  /** Offer `label`, taken with `accept`, for `OFFER_MS`. */
  show(label: string, accept: () => void): void;
  hide(): void;
}

/** The offer to watch a strike in its own time (#1174): a button that waits a while, then goes. */
export function createStrikeOffer(place: (element: HTMLElement) => void): StrikeOffer {
  let button: HTMLButtonElement | null = null;
  let timer: number | null = null;
  function hide(): void {
    if (timer !== null) window.clearTimeout(timer);
    timer = null;
    button?.remove();
    button = null;
  }
  return {
    show(label, accept) {
      hide();
      const made = element('button', { type: 'button', class: 'strike-offer' }, label);
      made.addEventListener('click', () => {
        hide();
        accept();
      });
      button = made;
      place(made);
      timer = window.setTimeout(hide, OFFER_MS);
    },
    hide,
  };
}
