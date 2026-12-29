import { animationLoop } from '../../util/animationLoop';
/**
 * The years as a part of the page (#446): the Holocene's track, back as far as ΔT reaches, its
 * ages under the slider; playing them by, with the travel view; and carbon-14 in the air under
 * the slider, with the eruptions the ice cores record, loaded once the layer is on.
 */

import type { Globe } from '../../globe/globe';
import type { DatingCard } from '../../ui/datingCard';
import type { Capabilities } from '../feature';
import type { PartContext } from '../part';
import { loadRadiocarbon, type Radiocarbon } from '../../data/radiocarbon';
import { eruptionsBetween, loadEruptions } from '../../data/eruptions';
import { RADIOCARBON_EVENTS } from '../../data/radiocarbonEvents';
import { aheadButton } from './aheadButton';
import { createRadiocarbonStrip } from './radiocarbonStrip';
import { curveRange } from '../../ui/curveDetail';
import { dragYears } from './stripDrag';
import { recordStrips } from './recordStrips';
import { loadOnce, type LoadOnce } from '../../state/loadOnce';
import { carriesOn, followCoast, yearPath } from '../../state/yearsAhead';
import { layerTurned, type Layer, type ViewState } from '../../state/viewState';
import { astronomicalYear, formatYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { blankText, createHistoryTrack, EARTH_AHEAD, trackNote } from '../../ui/historyTrack';
import { yearPlayhead } from '../../time/yearPlay';
import type { PlaySpeed, SpeedLevel } from '../../time/playSpeeds';
import type { Moment } from '../../time/moment';
import { zoomRoom, zoomTarget, type ZoomTarget } from '../../state/timeZoom';
import { travelTrip, tripTurn } from './travelTrip';
import { travelBrings, windowing } from './windowing';
import { yearOfMa } from '../../data/iceSheets';
import { isAhead, LAST_YEAR, PRESENT_YEAR } from '../../time/present';
import { createPeriodBands } from '../../ui/periodBands';
import { levelAhead, measuredYear } from './warmingMarks';
import { yearTicks } from './yearTicks';

/** What the years ask of the rest of the page. */
export interface YearsContext extends PartContext {
  readonly globe: Pick<Globe, 'setEvenLight' | 'flyTo'>;
  /** The card that carries a date across a curve. */
  readonly datingCard: Pick<DatingCard, 'open'>;
  /** The first year ΔT reaches. */
  /** The travel view came or went: what rests while travelling shows again. */
  travelChanged(state: ViewState): void;
  /** What the borders last said changed: nothing until they change. */
  statesSaid(): string;
  /** What the Holocene's Earth shows, while it shows. */
  holoceneText(): string | null;
  /** Zoomed out of the Holocene into deep time (#1074): show where it landed. */
  land(target: ZoomTarget): void;
  /** What is changed next is a step the browser's Back undoes. */
  step(): void;
}

export interface YearsPart {
  /** In the bar: the way into the years ahead (#2286), above the track. */
  readonly rows: readonly HTMLElement[];
  readonly track: { readonly root: HTMLElement; readonly extras: HTMLElement };
  /** The track, the bands and the strip, as the view has them. */
  readonly show: (state: ViewState) => void;
  readonly stop: () => void;
  /** The travel view, on or off. */
  readonly setTravel: (open: boolean) => void;
  /** Whether the reader is travelling through the years. */
  readonly travelling: () => boolean;
  /** The calibration curves, loaded once. */
  readonly curves: () => Promise<Radiocarbon>;
  /** Under the slider, where a feature's curve goes (#2245), and the years it is drawn over. */
  readonly lane: Omit<Capabilities['yearsTrack'], 'states'>;
  /** Deep time, or an eclipse picked, ends a trip through the years. */
  readonly settle: (state: ViewState) => void;
}

export function mountYears(context: YearsContext): YearsPart {
  const { base, fetchJson, store } = context;
  // The Holocene track, as far back as ΔT reaches; the speed picked, until then the years' own
  // (#984); where Play went back to, said while it plays (#982).
  let historySpeed: SpeedLevel | null = null;
  let historyPlaying = false;
  let playedFrom: { first: number; last: number; present: number } | null = null;
  const historyFrames = animationLoop(tickHistory, 0.08);
  let historyHead = yearPlayhead();
  // The Holocene's ages under its slider; a tap goes to an age's start.
  const historyBands = createPeriodBands(
    (ma) => {
      stopHistory();
      // To the age's start, or the years shown's first where it starts before them.
      setYear(Math.max(window.shown(store.get()).first, yearOfMa(ma)));
    },
    // In the years, a moment is its year (the ends without the CE everyone assumes); the
    // round marks are every other millennium.
    {
      words: (ma) => formatYear(astronomicalYear(yearOfMa(ma))),
      short: (ma) => formatYear(astronomicalYear(yearOfMa(ma))).replace(/ CE$/, ''),
      marks: yearTicks,
    },
  );
  // The curves and the eruptions the ice cores record (HolVol), under the curve, loaded when the
  // layer is first on. A failed load waits for Try again in its notice, not asked again as the
  // years play (#1130).
  const once = <T>(what: string, fetch: () => Promise<T>): LoadOnce<T> =>
    loadOnce({
      fetch,
      what,
      context: {
        notify: (message, retry) => {
          context.notify(message, retry);
        },
        refresh: () => {
          showRadiocarbon(store.get());
          strips.show(store.get(), window.shown(store.get()));
        },
      },
      retryInNotice: true,
    });
  // The records drawn under the slider, with their layers on.
  // A warming level tapped (#2183) is a step: Back returns to the year and the map left.
  const step = (to: (state: ViewState) => ViewState): void => {
    stopHistory();
    context.step();
    store.set(to);
  };
  const strips = recordStrips(context, once, goToYear, {
    onMeasured: (year) => {
      step((state) => measuredYear(state, year));
    },
    onLevel: (level, year) => {
      step((state) => levelAhead(state, level, year));
    },
  });
  const radiocarbonStrip = createRadiocarbonStrip(
    context.why('radiocarbon', 'Carbon-14 in the air'),
    (curve, name) => {
      context.datingCard.open(curve, name);
    },
    () => {
      store.set((state) => layerTurned(state, 'carbonMade', !state.layers.has('carbonMade')));
    },
  );
  const stack = strips.stack(radiocarbonStrip.root);
  const ahead = aheadButton(step);
  const historyTrack = createHistoryTrack(
    {
      onYear: goToYear,
      onPlay(play) {
        if (play) startHistory();
        else stopHistory();
      },
      onSpeed(speed) {
        historySpeed = speed;
        showHistory(store.get());
      },
      onEndTravel() {
        stopHistory();
        setTravel(false);
      },
      onZoom(factor) {
        const state = store.get();
        const to = zoomTarget(window.shown(state), state.time.date.year, factor, LAST_YEAR);
        if (to.model === 'years') window.set(to.window);
        else context.land(to);
      },
      onPan(share) {
        window.pan(share);
      },
      onPath(scenario) {
        store.set((state) => ({
          ...state,
          climate: {
            ...state.climate,
            scenario,
            // Never compared with itself, as the link refuses.
            compare: state.climate.compare === scenario ? null : state.climate.compare,
          },
        }));
      },
      onCompare(compare) {
        store.set((state) => ({ ...state, climate: { ...state.climate, compare } }));
      },
    },
    historyBands.root,
    stack,
    context.why('industrial', 'The industrial era’s phases'),
  );
  const radiocarbonLoad = once('the radiocarbon curves', () =>
    loadRadiocarbon(`${base}data/radiocarbon.json`, fetchJson),
  );
  const eruptionsLoad = once('the eruptions', () =>
    loadEruptions(`${base}data/eruptions.json`, fetchJson),
  );
  /** The strip, for the years shown, from the curve of the hemisphere one stands in. */
  function showRadiocarbon(state: ViewState): void {
    const on = state.layers.has('radiocarbon') && state.mode === 'globe' && state.ma === null;
    if (!on) {
      radiocarbonStrip.render(null);
      return;
    }
    radiocarbonStrip.setMade(state.layers.has('carbonMade'));
    radiocarbonLoad.want();
    const radiocarbon = radiocarbonLoad.value();
    if (radiocarbon === null) {
      radiocarbonStrip.render(null);
      return;
    }
    eruptionsLoad.want();
    const eruptions = eruptionsLoad.value();
    const south = (state.location?.latitude ?? 1) < 0;
    const { first, last } = window.shown(state);
    radiocarbonStrip.render({
      year: state.time.date.year,
      curve: south ? radiocarbon.curves.shcal20 : radiocarbon.curves.intcal20,
      name: south ? 'SHCal20' : 'IntCal20',
      first,
      last,
      events: RADIOCARBON_EVENTS,
      eruptions: eruptions === null ? null : eruptionsBetween(eruptions, first, last),
    });
  }
  /**
   * The travel view, on as the years play and until the reader leaves it: even light, states
   * and ways of life, the year's ice and sea; markers of single finds and events resting.
   */
  function setTravel(open: boolean): void {
    if (open === travelling) return;
    travelling = open;
    context.globe.setEvenLight(open);
    // The trip is about peoples and states: their borders, and how people lived where no
    // state is drawn, come on with it, and go with it if it brought them.
    // Said the first time; one the reader turns off stays off (#983).
    const { bring, note } = open ? trip.open(store.get().layers) : { bring: [], note: null };
    const taken = new Set<Layer>(open ? [] : trip.close());
    // It stays in ⓘ for the trip; on a phone it is said only there, not over the globe (#1050).
    tripNote = note;
    if (note !== null && !globalThis.matchMedia('(max-width: 600px)').matches) context.notify(note);
    if (bring.length > 0 || taken.size > 0) {
      store.set((state) => ({
        ...state,
        layers: new Set([...state.layers, ...bring].filter((layer) => !taken.has(layer))),
      }));
    }
    const now = store.get();
    context.travelChanged(now);
    showHistory(now);
  }
  // While the track is open, the globe is lit evenly and the markers of single finds and
  // events rest: at years a second they flicker past without meaning.
  let travelling = false;
  let tripNote: string | null = null;
  const [trip, turn] = [travelTrip(), tripTurn(context.globe)];

  function historyFirst(): number {
    return Math.ceil(context.deltaT().firstYear) + 1;
  }

  // The years the bar shows (#749), and the fit when a layer with a span is turned on.
  const window = windowing(store, () => ({ first: historyFirst(), last: LAST_YEAR }));

  const range = curveRange((years) => {
    window.set(years);
  });
  historyTrack.root.append(range.button);
  const carbon = radiocarbonStrip.root.querySelector<HTMLElement>('.radiocarbon-plot');
  if (carbon) dragYears(carbon, () => window.shown(store.get()), goToYear);

  function setTime(time: Moment): void {
    store.set((state) => ({ ...state, time, selection: null }));
  }

  function speedsShown(state: ViewState): { speeds: PlaySpeed[]; speed: SpeedLevel } {
    const { speeds, speed } = window.speeds(state, historySpeed);
    return { speeds, speed: speed.level };
  }

  function setYear(year: number): void {
    store.set((state) => ({
      ...followCoast(state),
      time: moveToYear(state.time, astronomicalYear(year)),
      selection: null,
    }));
  }

  /** The reader picked a year: play stops there. */
  function goToYear(year: number): void {
    stopHistory();
    setYear(year);
  }

  function startHistory(): void {
    store.set(followCoast);
    const from = window.start(store.get());
    playedFrom = from && { ...window.shown(store.get()), present: PRESENT_YEAR };
    if (from !== null) setTime(from);
    turn.start(playedFrom?.first === historyFirst());
    historyPlaying = true;
    setTravel(true);
    historyHead = yearPlayhead();
    historyFrames.start();
    showHistory(store.get());
  }

  // A new year at most every 80 ms: the scheduler accumulates time between updates.
  function tickHistory(seconds: number): void {
    const { time, done } = window.step(store.get(), historySpeed, seconds, historyHead);
    if (time !== null) setTime(time);
    if (done) stopHistory();
  }

  function stopHistory(): void {
    if (!historyPlaying) return;
    historyPlaying = false;
    historyFrames.stop();
    showHistory(store.get());
  }

  function showHistory(state: ViewState): void {
    if (travelling) trip.seen(state.layers);
    window.fitNew(state, historyPlaying);
    const shown = window.shown(state);
    range.show(shown, state.time.date.year);
    const cursor = (state.time.date.year - shown.first) / Math.max(1, shown.last - shown.first);
    stack.style.setProperty(
      '--curve-year',
      cursor >= 0 && cursor <= 1 ? String(cursor * 100) + '%' : '-10px',
    );
    ahead.show(state, shown.first);
    const past = isAhead(state.time.date.year);
    // The year's sea and ice are a record's: past today the globe keeps today's, and says so.
    const earth = context.holoceneText();
    showRadiocarbon(state);
    strips.show(state, shown);
    // Unclamped: the years run past 1950, where deep time's present stops.
    const maOf = (year: number): number => (1950 - year) / 1e6;
    historyBands.render({
      oldest: maOf(shown.first),
      ma: maOf(state.time.date.year),
      youngest: maOf(shown.last),
      playing: historyPlaying,
    });
    historyTrack.render({
      year: state.time.date.year,
      first: shown.first,
      last: shown.last,
      playing: historyPlaying,
      travelling,
      ...speedsShown(state),
      zoom: zoomRoom(shown, LAST_YEAR),
      changes: trackNote({
        empires: state.layers.has('empires'),
        said: context.statesSaid(),
        travelling,
        brings: travelBrings(state.layers).length > 0,
        from: historyPlaying ? playedFrom : null,
        ahead: past,
      }),
      blank: state.layers.has('empires') ? blankText(state.layers.has('ways')) : null,
      earth: earth !== null && past ? EARTH_AHEAD : earth,
      brought: travelling ? tripNote : null,
      path: yearPath(state),
      compare: state.climate.compare,
      comparable: carriesOn(state.layers),
    });
  }

  /** The curves, for carrying a date across one: loaded once, with or without their layer. */
  function radiocarbonCurves(): Promise<Radiocarbon> {
    const radiocarbon = radiocarbonLoad.value();
    return radiocarbon === null
      ? loadRadiocarbon(`${base}data/radiocarbon.json`, fetchJson)
      : Promise.resolve(radiocarbon);
  }

  return {
    track: historyTrack,
    rows: [ahead.root, historyTrack.root],
    show: showHistory,
    stop: stopHistory,
    setTravel,
    travelling: () => travelling,
    curves: radiocarbonCurves,
    lane: {
      add(strip, plot) {
        stack.append(strip);
        dragYears(plot, () => window.shown(store.get()), goToYear);
      },
      shown: (state) => window.shown(state),
    },
    settle(state) {
      if (state.layers.has('futures') && state.climate.coast) stopHistory();
      if (state.ma === null && state.selection === null) return;
      stopHistory();
      setTravel(false);
    },
  };
}
