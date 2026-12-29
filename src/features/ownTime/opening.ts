/**
 * Opening an event's clock (#1173, #1191): deep time held at it, what it draws drawn as it plays,
 * the camera guided, the globe kept clear of the clock beside it, and deep time's header lent the
 * clock's moment. Split from `index.ts`, which keeps one clock open at a time.
 */

import { roundMa } from '../../deepTime/scale';
import type { StoryDate } from '../../deepTime/storyDate';
import { formatMa } from '../../time/format';
import type { Capabilities, FeatureCore } from '../feature';
import { createGuide } from './guide';
import type { LegendItem } from './legend';
import type { LossGauge } from './lossGauge';
import type { ProxyChart } from './proxyChart';
import { createStrikeClock, type DatedWindow, type StrikeClock } from './strikeClock';
import type { OwnTimeEvent, OwnTimeTools } from '.';

/** Seconds in a million years. */
const MYR = 1e6 * 365.25 * 86_400;
/** How often the header may be written again as a clock plays, ms: four times a second. */
const LEND_MS = 250;

export type Lent = Pick<Capabilities, 'strikes' | 'deepTime' | 'overPage'>;

/** A clock starting further right than this share of the page sits beside the globe (#1266). */
const BESIDE = 0.35;

/**
 * Keep the globe centred in the space left of `root` while it sits beside it, as the boundaries'
 * sheet does, so what the camera turns to is not behind it (#1266). Returns how to stop.
 */
function keepClear(
  root: HTMLElement,
  globe: Pick<Capabilities['strikes'], 'setInsets'>,
): () => void {
  const inset = (): void => {
    const box = root.getBoundingClientRect();
    const beside = box.width > 0 && box.left > window.innerWidth * BESIDE;
    globe.setInsets({ right: beside ? window.innerWidth - box.left : 0 });
  };
  const observer = new ResizeObserver(inset);
  observer.observe(root);
  window.addEventListener('resize', inset);
  return () => {
    observer.disconnect();
    window.removeEventListener('resize', inset);
    globe.setInsets({ right: 0 });
  };
}

/**
 * The moment lent deep time's header (#1222): the header is written again only when its words
 * change, and at most every `LEND_MS` as a clock plays; at once when the clock closes.
 */
export function createLender(core: Pick<FeatureCore, 'refresh'>): {
  lend(next: StoryDate | null): void;
  readonly lent: () => StoryDate | null;
} {
  let lending: StoryDate | null = null;
  let writing: ReturnType<typeof setTimeout> | null = null;
  return {
    lend(next) {
      if (next?.when === lending?.when) return;
      lending = next;
      if (next === null) {
        if (writing !== null) clearTimeout(writing);
        writing = null;
        core.refresh();
        return;
      }
      writing ??= setTimeout(() => {
        writing = null;
        core.refresh();
      }, LEND_MS);
    },
    lent: () => lending,
  };
}

/**
 * Deep time carried along by the clock of its own story (#1218): moved to the clock's moment, and
 * handed back at its end. For any other event, nothing.
 */
function carried(
  core: Pick<FeatureCore, 'change'>,
  event: OwnTimeEvent,
): { at(seconds: number): void; handBack(): void; from(ma: number | null): number | undefined } {
  const { deep } = event;
  const move = (ma: number): void => {
    const to = roundMa(ma);
    core.change((state) => (state.ma === null || state.ma === to ? state : { ...state, ma: to }));
  };
  return {
    at(seconds) {
      if (deep !== undefined) move(deep.maAt(seconds));
    },
    // Whether played to its end or skipped, from its end.
    handBack() {
      if (deep !== undefined) move(deep.maAt(event.scale.secondsAt(event.scale.end)));
    },
    from: (ma) => (deep === undefined || ma === null ? undefined : deep.secondsAt(ma)),
  };
}

/**
 * An event's dated window, what it draws to illustrate and what it took, for its clock, where it
 * has them.
 */
function marked(event: OwnTimeEvent): {
  dated?: DatedWindow;
  drawn?: string;
  loss?: LossGauge;
  proxies?: readonly ProxyChart[];
  lingers?: readonly number[];
  legend?: readonly LegendItem[];
} {
  return {
    ...(event.proxies === undefined ? {} : { proxies: event.proxies }),
    ...(event.lingers === undefined ? {} : { lingers: event.lingers }),
    ...(event.legend === undefined ? {} : { legend: event.legend }),
    ...(event.dated === undefined ? {} : { dated: event.dated }),
    ...(event.drawn === undefined ? {} : { drawn: event.drawn }),
    ...(event.loss === undefined ? {} : { loss: event.loss }),
  };
}

/** What a clock is opened with. */
interface Opening {
  readonly core: Pick<FeatureCore, 'globe' | 'change' | 'refresh'>;
  readonly lent: Lent;
  readonly tools: OwnTimeTools;
  readonly lender: ReturnType<typeof createLender>;
}

/**
 * Open `event`'s clock, deep time held at `ma` (if it is in deep time) until it closes, and what it
 * draws drawn as it plays; `closed` is told once it has closed.
 */
export function openClock(
  { core, lent, tools, lender }: Opening,
  event: OwnTimeEvent,
  ma: number | null,
  closed: () => void,
): StrikeClock {
  const held = ma !== null && lent.deepTime.hold();
  if (ma !== null) core.change((state) => (state.ma === null ? state : { ...state, ma }));
  const playing = event.play(tools);
  const guide = createGuide(event.views ?? [], { camera: lent.strikes, input: lent.strikes.on });
  const deep = carried(core, event);
  const zero = event.ma ?? ma;
  let stopClear = (): void => undefined;
  document.documentElement.toggleAttribute('data-own-time', true);
  let restoring = event.pausedAt !== undefined;
  const clock = createStrikeClock({
    title: event.title,
    onTimeline: event.onTimeline === true,
    phases: event.phases,
    scale: event.scale,
    ...marked(event),
    onMoment: (seconds) => {
      playing.at(seconds);
      // Keep a saved camera on arrival. The guide can take over once the reader moves time.
      if (!restoring) guide.at(seconds);
      restoring = false;
      deep.at(seconds);
      if (zero === null) return;
      const at = zero - seconds / MYR;
      lender.lend({ when: formatMa(at), what: null, ma: at });
    },
    holds: () => playing.holds?.() ?? null,
    onClose: () => {
      playing.end();
      guide.end();
      stopClear();
      closed();
      document.documentElement.toggleAttribute('data-own-time', false);
      lender.lend(null);
      deep.handBack();
      if (held) lent.deepTime.resume();
    },
    closeAtEnd: event.deep !== undefined,
  });
  if (event.onTimeline === true) lent.overPage.add(clock.root, 'timeline');
  else {
    lent.overPage.add(clock.root);
    stopClear = keepClear(clock.root, lent.strikes);
  }
  clock.open(event.pausedAt ?? deep.from(ma), restoring);
  return clock;
}
