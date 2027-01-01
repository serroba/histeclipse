/**
 * The Years bar's window (#749), as the years part holds it: the years shown, a window picked,
 * and the fit when the reader turns on a layer with a span of years.
 */

import { CURVES, type Layer } from '../../layers/layers';
import { accountYears, evidenceYears, societySpan } from '../../data/societyPlaces';
import { energyPace } from './energyPace';
import { WORLD_SPANS } from '../../data/worldYears';
import type { Store } from '../../state/store';
import { followCoast } from '../../state/yearsAhead';
import type { ViewState } from '../../state/viewState';
import { clampWindow, fitFor, panned, layerSpan, type YearsWindow } from '../../state/yearsWindow';
import type { Moment } from '../../time/moment';
import {
  byMonth,
  defaultLevel,
  speedAt,
  speedsFor,
  type PlaySpeed,
  type SpeedLevel,
} from '../../time/playSpeeds';
import { astronomicalYear } from '../../time/year';
import { moveToMonth, moveToYear } from '../../time/yearInput';
import type { YearPlayhead } from '../../time/yearPlay';

/** The travel view's own layers: borders and how people lived, for a trip through history. */
const TRAVEL_LAYERS: readonly Layer[] = ['empires', 'ways'];

/**
 * The curves that a link without years opens the bar on, as their panels always showed them over
 * their own (#2245): over the whole Holocene they would be a sliver at its end.
 */
const OWN_YEARS: readonly Layer[] = [
  'warming',
  'energy',
  'amoc',
  'dams',
  'nightLights',
  'fertiliser',
  'groundwater',
  'fishing',
  'builtUp',
  'oceanAcidity',
  'landWater',
  'haze',
  'forestLoss',
];

function fitEnergy(state: ViewState, added: Layer[]) {
  if (added.length !== 1 || added[0] !== 'energy' || state.energyView === 'countries')
    return fitFor(added);
  if (state.energyView === 'accounts') return accountYears;
  if (state.energyView === 'societies') return societySpan(state.time.date.year);
  return WORLD_SPANS[state.energyView === 'planet' ? 'world' : state.energyView];
}

/** Keep the years already under comparison. Adding Carbon-14 to a modern
 * record would otherwise stretch the axis across the whole Holocene. */
function newRecords(
  { layers, yearsWindow }: Pick<ViewState, 'layers' | 'yearsWindow'>,
  was: ReadonlySet<Layer> | null,
): Layer[] {
  if (was === null) return OWN_YEARS.filter((layer) => layers.has(layer));
  const comparing = yearsWindow !== null || CURVES.some(({ id }) => was.has(id) && layers.has(id));
  return [...layers].filter(
    (layer) => !was.has(layer) && !(comparing && CURVES.some(({ id }) => id === layer)),
  );
}

/** The layers whose colours fill the globe over the years: states' fills would hide them (#2182). */
const FILLS_GLOBE: readonly Layer[] = ['temperature', 'futures'];

/** The layers with years of their own that borders belong beside: whose mines they were (#2079). */
const BESIDE_BORDERS: readonly Layer[] = ['ancientMining'];

/** Whether the reader came for `layer` itself, which borders would only cover. */
function standsAlone(layer: Layer): boolean {
  return (
    FILLS_GLOBE.includes(layer) || (layerSpan(layer) !== null && !BESIDE_BORDERS.includes(layer))
  );
}

/**
 * The layers playing brings, of the travel view's own that are off: none when a layer with
 * years of its own is on, as El Niño is, or one that colours the whole globe; the reader came
 * for that, not for borders.
 */
export function travelBrings(layers: ReadonlySet<Layer>): Layer[] {
  if ([...layers].some(standsAlone)) return [];
  return TRAVEL_LAYERS.filter((layer) => !layers.has(layer));
}

export interface Windowing {
  /** Keep the current zoom while scrubbing. Entering a record from outside is a Back step. */
  visit(year: number, record: YearsWindow | undefined, step: () => void): void;
  /** The years the bar shows: the window picked, held to the track, or the whole track. */
  shown(state: ViewState): YearsWindow;
  /** First and last playable dates inside the zoom, for the replay notice. */
  playable(state: ViewState): YearsWindow;
  /**
   * Shows a window (null for the whole track); a year outside it moves to its last, or, when
   * the window was slid (#749), to its nearer end.
   */
  set(window: YearsWindow | null, nearer?: boolean): void;
  /**
   * Slides the window by `share` of it (#749), positive towards today, along the years' track
   * (earlier than its start is deep time's, by zooming out). A year left behind is carried at
   * the nearer end; a swipe too small to move a whole year is kept until the swipes add up.
   */
  pan(share: number): void;
  /**
   * Fits the bar to the layers turned on since last seen, and the year shown, so turning a
   * layer on never moves the reader in time. Not while playing (the travel view's own layers),
   * in deep time, or on the first showing (a link's layers), but for a curve that reads over its
   * own years alone, where the link names none.
   */
  fitNew(state: ViewState, playing: boolean): void;
  /** The speeds for the years shown (#915), and the one at the level picked, or, none picked,
   * at the years' own default (#984). */
  speeds(state: ViewState, level: SpeedLevel | null): { speeds: PlaySpeed[]; speed: PlaySpeed };
  /**
   * Where playing starts: the window's start if the moment is at its end, outside it, or at
   * today with years before it shown (#2179): Play from today tells how we got here, then goes
   * on along the paths; from any other year it carries on from there.
   */
  start(state: ViewState): Moment | null;
  /**
   * One frame of play, `seconds` long, at the level picked: the moment to show next (null if
   * the same), and whether the window's end is reached. Month by month under a year a second.
   */
  step(
    state: ViewState,
    level: SpeedLevel | null,
    seconds: number,
    head: YearPlayhead,
  ): { readonly time: Moment | null; readonly done: boolean };
}

/** Today, as far as the bar tells it: the year, and its month (1–12). */
interface Today {
  readonly year: number;
  readonly month: number;
}

/** Months since January of year 0. */
const monthIndex = (year: number, month: number): number => year * 12 + month - 1;

/**
 * One frame of play in a window: month by month under a year a second, to its last month
 * (`last`, months since January of year 0); else year by year, to its last year.
 */
function playStep(
  state: ViewState,
  window: YearsWindow,
  last: number,
  { yearsPerSecond }: PlaySpeed,
  seconds: number,
  head: YearPlayhead,
): { readonly time: Moment | null; readonly done: boolean } {
  const { year, month } = state.time.date;
  if (byMonth(yearsPerSecond)) {
    const at = monthIndex(year, month);
    const next = head.step(at, yearsPerSecond * 12, seconds, last);
    const time =
      next === at
        ? null
        : moveToMonth(
            state.time,
            astronomicalYear(Math.floor(next / 12)),
            (((next % 12) + 12) % 12) + 1,
          );
    return { time, done: next >= last };
  }
  const next = head.step(year, yearsPerSecond, seconds, window.last);
  const time = next === year ? null : moveToYear(state.time, astronomicalYear(next));
  return { time, done: next >= window.last };
}

/** The window slid by `share` of it along `whole`; null where that moves no whole year. */
function slidBy(window: YearsWindow, share: number, whole: YearsWindow): YearsWindow | null {
  const next = panned(window, share * (window.last - window.first), whole);
  return next !== null && (next.first !== window.first || next.last !== window.last) ? next : null;
}

function visitRecord(
  store: Pick<Store<ViewState>, 'get' | 'set'>,
  shown: Windowing['shown'],
): Windowing['visit'] {
  return (year, record, step) => {
    const state = store.get();
    const current = state.time.date.year;
    const visible = shown(state);
    const jump =
      record !== undefined &&
      (current < record.first ||
        current > record.last ||
        year < visible.first ||
        year > visible.last);
    if (jump) step();
    store.set({
      ...followCoast(state),
      time: moveToYear(state.time, astronomicalYear(year)),
      selection: null,
      yearsWindow: jump ? { first: record.first, last: record.last } : state.yearsWindow,
    });
  };
}

function observationRange(visible: YearsWindow): YearsWindow {
  const stops = evidenceYears.filter((y) => y >= visible.first && y <= visible.last);
  return { first: stops[0] ?? visible.first, last: stops.at(-1) ?? visible.last };
}

function playbackControls(
  shown: Windowing['shown'],
  today: () => Today,
): Pick<Windowing, 'start' | 'speeds' | 'step' | 'playable'> {
  /** The last month the window plays to: today's if it ends in the present. */
  function lastMonth(window: YearsWindow): number {
    const { year, month } = today();
    return monthIndex(window.last, window.last === year ? month : 12);
  }
  function playback(state: ViewState, level: SpeedLevel | null) {
    const visible = shown(state);
    const pace = energyPace(state, visible);
    const range = pace?.observations === true ? observationRange(visible) : visible;
    const years = range.last - range.first;
    const speed =
      pace?.speeds.find((s) => s.level === (level ?? 'medium')) ??
      speedAt(years, level ?? defaultLevel(years));
    return { range, pace, speed };
  }
  return {
    playable: (state) => playback(state, null).range,
    speeds(state, level) {
      const { range, pace, speed } = playback(state, level);
      return { speeds: pace?.speeds ?? speedsFor(range.last - range.first), speed };
    },
    start(state) {
      const { range: window, pace } = playback(state, null);
      const { year, month } = state.time.date;
      if (pace)
        return year < window.first || year >= window.last
          ? moveToYear(state.time, astronomicalYear(window.first))
          : null;
      const at = monthIndex(year, month);
      const now = today();
      const atToday = at === monthIndex(now.year, now.month) && window.first < now.year;
      if (at < lastMonth(window) && year >= window.first && !atToday) return null;
      return moveToMonth(state.time, astronomicalYear(window.first), 1);
    },
    step(state, level, seconds, head) {
      const { range, pace, speed } = playback(state, level);
      if (!pace) return playStep(state, range, lastMonth(range), speed, seconds, head);
      const year = state.time.date.year;
      const next = head.step(year, speed.yearsPerSecond, seconds, range.last);
      const target =
        pace.observations && next !== year
          ? (evidenceYears.find((y) => y > year && y <= range.last) ?? year)
          : next;
      return {
        time: target === year ? null : moveToYear(state.time, astronomicalYear(target)),
        done: target >= range.last,
      };
    },
  };
}

export function windowing(
  store: Pick<Store<ViewState>, 'get' | 'set'>,
  whole: () => YearsWindow,
  /**
   * Today's year and month (1–12): playing to this year stops at this month, and a year left
   * outside a window comes back to today where the window holds it.
   */
  today: () => Today = () => {
    const now = new Date();
    return { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 };
  },
): Windowing {
  let before: ReadonlySet<Layer> | null = null;
  let chapter: ViewState['energyChapter'] = null;
  let owed = 0;
  const shown = (state: ViewState): YearsWindow =>
    state.yearsWindow === null ? whole() : (clampWindow(state.yearsWindow, whole()) ?? whole());
  function set(window: YearsWindow | null, nearer = false): void {
    const held = window === null ? null : clampWindow(window, whole());
    const range = held ?? whole();
    store.set((state) => {
      const year = state.time.date.year;
      const inside = year >= range.first && year <= range.last;
      // Today where the window holds it: a window that runs on to 2100 opens on now, not on
      // the paths' end (#2179).
      const now = Math.min(range.last, Math.max(range.first, today().year));
      const to = !nearer ? now : year < range.first ? range.first : range.last;
      const time = inside ? state.time : moveToYear(state.time, astronomicalYear(to));
      return { ...state, yearsWindow: held, time };
    });
  }
  return {
    shown,
    set,
    visit: visitRecord(store, shown),
    pan(share) {
      const next = slidBy(shown(store.get()), (owed += share), whole());
      if (next === null) return;
      owed = 0;
      set(next, true);
    },
    ...playbackControls(shown, today),
    fitNew(state, playing) {
      const changingChapter = chapter !== state.energyChapter;
      chapter = state.energyChapter;
      const was = before;
      before = state.layers;
      if (playing || state.ma !== null || (was === null && state.yearsWindow !== null)) return;
      if (was === state.layers) return;
      // A chapter and its named return supply their own window, including manual zoom.
      if (changingChapter && state.yearsWindow && (chapter !== null || state.layers.has('energy')))
        return;
      const added = newRecords(state, was);
      // A named energy journey has already fitted its record, including paired border layers.
      if (state.yearsWindow && state.explore !== null && added.includes('energy')) return;
      const fit = fitEnergy(state, added);
      if (fit === null) return;
      const year = state.time.date.year;
      const around = { first: Math.min(fit.first, year), last: Math.max(fit.last, year) };
      // After every listener has the change shown: one made inside it would reach later ones first.
      queueMicrotask(() => {
        set(around);
      });
    },
  };
}
