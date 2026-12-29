/**
 * Events watched in their own time (#1173, #1174, #1191): one clock over the page at a time,
 * shared by the layers that reach an event, so Chicxulub's opens from its crater (Impacts) and
 * from the end-Cretaceous (Extinctions) alike. Deep time is held at the event while its clock is
 * open, and resumes when it is closed. As deep time plays past an event it hands over to the
 * clock at Slow, and offers it faster, once however many layers reach it.
 *
 * An event that is deep time's own story, Earth and the Moon forming as the aeons begin (#1218),
 * carries deep time's moment along with its clock, opens at the moment deep time was at, and
 * when it ends or is closed hands back to deep time from the clock's end, playing on.
 *
 * What an event draws is its own (`OwnTimeEvent.play`): Chicxulub's strike and the ground round
 * it, or the Siberian Traps' fumes; the layers it draws on are added the first time it plays.
 */

import type { ClockScale } from '../../deepTime/clockScale';
import type { StoryDate } from '../../deepTime/storyDate';
import type { Pace } from '../../deepTime/playSpeed';
import type { LayerCapability } from '../../globe/layerCapabilities';
import type { Layer } from '../../layers/layers';
import type { GlobeLayer, LayerFactory } from '../../globe/layerHost';
import type { Capabilities, FeatureCore } from '../feature';
import type { LossGauge } from './lossGauge';
import type { GuideView } from './guide';
import type { LegendItem } from './legend';
import type { ProxyChart } from './proxyChart';
import type { EventPhase } from './phases';
import { createLender, openClock, type Lent } from './opening';
import { createStrikeOffer, OFFER_MS, type DatedWindow, type StrikeClock } from './strikeClock';

/** What an event playing on its clock is given to draw with. */
export interface OwnTimeTools {
  readonly strikes: Capabilities['strikes'];
  /** A layer on the globe, added the first time it is asked for and kept for the next. */
  layer<Input, Needs extends LayerCapability = never>(
    factory: LayerFactory<Input, Needs>,
  ): GlobeLayer<Input>;
}

/** An event drawing on its clock: shown at a moment, and taken away. */
export interface OwnTimePlay {
  at(seconds: number): void;
  end(): void;
  /** What play waits for at the last moment drawn, a file on its way, in words; null to go on. */
  holds?(): string | null;
}

export { phase, phaseAt, type EventPhase } from './phases';
export type { DatedWindow } from './strikeClock';
export type { LossGauge } from './lossGauge';
export type { LossGroups } from './lossGroups';
export type { LossLand } from './lossLand';
export type { LossRecovery, Recovery } from './lossRecovery';
export type { LossHistory } from './lossHistory';
export { createGuide, IDLE_MS, type Guide, type GuideView } from './guide';
export type { LegendItem } from './legend';
export type { ProxyChart, ProxyReading } from './proxyChart';

export interface OwnTimeEvent {
  /** In a guided view this clock can take the timeline's place. */
  readonly onTimeline?: boolean;
  /** A saved moment opens paused at this many seconds from the event. */
  readonly pausedAt?: number;
  /** Which event: the same one reached by two layers is watched once. */
  readonly key: string;
  /** What its clock is called: "Chicxulub, in its own time". */
  readonly title: string;
  readonly phases: readonly EventPhase[];
  readonly scale: ClockScale;
  /** Its offer's words: "Watch Chicxulub in its own time". */
  readonly offer: string;
  /**
   * How much it draws (#1206): of two ways to draw one event, reached at once by two layers, the
   * one with more takes the clock over. Chicxulub with the Deccan Traps fuming outranks it alone.
   */
  readonly rank?: number;
  /**
   * Deep time's moment, Ma, at `seconds` since the event, and the seconds at a moment: given, its
   * clock carries deep time along and hands back to it at its end (#1218).
   */
  readonly deep?: {
    maAt(seconds: number): number;
    secondsAt(ma: number): number;
  };
  /** Its extinction's dated window, where one is dated (#1228). */
  readonly dated?: DatedWindow;
  /** What it draws to illustrate, not measure, said under its clock (#1226). */
  readonly drawn?: string;
  /** What its extinction took, as a gauge of the life left on its clock (#1223). */
  readonly loss?: LossGauge;
  /** Measured records, drawn above its clock's slider (#1229). */
  readonly proxies?: readonly ProxyChart[];
  /** Its marks and colours on the globe, as a key under its clock (#1268). */
  readonly legend?: readonly LegendItem[];
  /** Its key moments, seconds since it: its clock's play lingers there to be read (#1267). */
  readonly lingers?: readonly number[];
  /** Where the camera looks as its clock plays, turned back there when left alone (#1266). */
  readonly views?: readonly GuideView[];
  /**
   * When its clock's zero is, Ma, where dated more closely than the moment it is watched from
   * (#1222): the end-Permian's start at Meishan, 251.941 Ma, not the 251.9 its card is at.
   */
  readonly ma?: number;
  /** Start drawing it, to be moved by its clock. */
  play(tools: OwnTimeTools): OwnTimePlay;
}

export interface OwnTime {
  /** Watch `event` now, deep time held at `ma` (if it is in deep time) until its clock closes. */
  watch(event: OwnTimeEvent, ma: number | null): void;
  /**
   * Deep time has played past `event` at `ma`: at Slow its clock opens; faster, it is offered
   * for a while. An event already open or offered is left as it is, unless this draws more of it
   * (`rank`). Says which it did.
   */
  arrive(event: OwnTimeEvent, ma: number): 'clock' | 'offer' | 'already';
  /**
   * The moment the open clock is at, lent deep time's header and bar (#1222), so they say the
   * age and period it shows, not the one deep time is held at; null with none open.
   */
  lent(): StoryDate | null;
  /** Whether a clock is open: it has the camera, and nothing else should turn it. */
  watching(): boolean;
  /**
   * The same clock, as the layer `layer` reaches it (#1676): what that layer opens or is offered
   * is its, so it closes when every layer that reached it is turned off.
   */
  from(layer: Layer): OwnTime;
  /**
   * The layers on now: a clock opened, or offered, only by layers that are off closes (#1676).
   * One opened by none, deep time's own story, stays.
   */
  keep(layers: ReadonlySet<Layer>): void;
}

/**
 * How deep time hands an event over to its clock (#1174): at Slow, on its own; faster, a reader
 * skimming the ages is not stopped, and is offered the clock instead.
 */
export function handover(pace: Pace): 'clock' | 'offer' {
  return pace === 'slow' ? 'clock' : 'offer';
}

/** What an event's drawing is lent: the strikes, and its layers, each added once and kept. */
function drawingTools(core: Pick<FeatureCore, 'globe'>, lent: Lent): OwnTimeTools {
  const layers = new Map<object, GlobeLayer<never>>();
  return {
    strikes: lent.strikes,
    layer<Input, Needs extends LayerCapability = never>(
      factory: LayerFactory<Input, Needs>,
    ): GlobeLayer<Input> {
      const made =
        (layers.get(factory) as GlobeLayer<Input> | undefined) ?? core.globe.addLayer(factory);
      layers.set(factory, made);
      return made;
    },
  };
}

/** Whether `by`, the layers that reached a clock, are all off now: none is deep time's own. */
const left = (by: ReadonlySet<Layer>, layers: ReadonlySet<Layer>): boolean =>
  by.size > 0 && ![...by].some((layer) => layers.has(layer));

export function createOwnTime(
  core: Pick<FeatureCore, 'globe' | 'change' | 'refresh'>,
  lent: Lent,
): OwnTime {
  const tools = drawingTools(core, lent);
  const offer = createStrikeOffer((element) => {
    lent.overPage.add(element);
  });
  let clock: StrikeClock | null = null;
  // The event open, and the event offered last and until when (ms): it goes after a while.
  // Each with the layers that reached it, none for deep time's own story (#1676).
  let open: { readonly key: string; readonly rank: number; readonly by: Set<Layer> } | null = null;
  let offered: {
    readonly key: string;
    readonly rank: number;
    readonly until: number;
    readonly by: Set<Layer>;
  } | null = null;
  const lender = createLender(core);

  function watch(event: OwnTimeEvent, ma: number | null, by: Layer | null = null): void {
    // The same event drawn more fully keeps the layers that reached it already.
    const reached = new Set(open?.key === event.key ? open.by : []);
    if (by !== null) reached.add(by);
    offer.hide();
    offered = null;
    // One at a time: closing the last ends what it drew.
    clock?.close();
    clock?.root.remove();
    open = { key: event.key, rank: event.rank ?? 0, by: reached };
    clock = openClock({ core, lent, tools, lender }, event, ma, () => {
      open = null;
    });
  }

  function arrive(
    event: OwnTimeEvent,
    ma: number,
    by: Layer | null = null,
  ): 'clock' | 'offer' | 'already' {
    const now = performance.now();
    const rank = event.rank ?? 0;
    const live = offered !== null && now < offered.until ? offered : null;
    // Open or offered already, as fully drawn: left as it is, this layer reaching it too.
    const same = [open, live].filter((each) => each?.key === event.key && each.rank >= rank);
    if (same.length > 0) {
      if (by !== null) for (const each of same) each?.by.add(by);
      return 'already';
    }
    const handing = handover(lent.deepTime.pace());
    if (handing === 'clock') {
      watch(event, ma, by);
      return 'clock';
    }
    offered = { key: event.key, rank, until: now + OFFER_MS, by: new Set(by === null ? [] : [by]) };
    offer.show(event.offer, () => {
      watch(event, ma, by);
    });
    return 'offer';
  }

  const ownTime: OwnTime = {
    watch,
    arrive,
    lent: lender.lent,
    watching: () => open !== null,
    from: (layer) => ({
      ...ownTime,
      watch: (event, ma) => {
        watch(event, ma, layer);
      },
      arrive: (event, ma) => arrive(event, ma, layer),
    }),
    keep(layers) {
      if (offered !== null && left(offered.by, layers)) {
        offer.hide();
        offered = null;
      }
      if (open !== null && left(open.by, layers)) clock?.close();
    },
  };
  return ownTime;
}
