import { describe, expect, it, vi } from 'vitest';

import { createStore } from '../../state/store';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { yearPlayhead } from '../../time/yearPlay';
import { travelBrings, windowing } from './windowing';

const WHOLE = { first: -9699, last: 2026 };
const start = (year: number): ViewState => {
  const base = defaultViewState(new Date('2026-06-15T12:00:00Z'));
  return { ...base, time: moveToYear(base.time, astronomicalYear(year)) };
};
const settle = (): Promise<void> =>
  new Promise((done) => {
    queueMicrotask(done);
  });

describe('the Years bar’s window (#749)', () => {
  it('opens world supply links on their own years and keeps the separate benchmark in view', async () => {
    const store = createStore<ViewState>({
      ...start(1800),
      layers: new Set(['energy']),
      energyView: 'world',
    });
    windowing(store, () => WHOLE).fitNew(store.get(), false);
    await settle();
    expect(store.get().yearsWindow).toEqual({ first: 1800, last: 2025 });
    expect(store.get().time.date.year).toBe(1800);
  });

  it('keeps the working hours window on direct entry', async () => {
    const store = createStore<ViewState>({
      ...start(2020),
      layers: new Set(['energy']),
      energyView: 'labour',
    });
    windowing(store, () => WHOLE).fitNew(store.get(), false);
    await settle();
    expect(store.get().yearsWindow).toEqual({ first: 2005, last: 2024 });
    expect(store.get().time.date.year).toBe(2020);
  });

  it('uses the range of both food editions on direct entry', async () => {
    const store = createStore<ViewState>({
      ...start(2011),
      layers: new Set(['energy']),
      energyView: 'food',
    });
    windowing(store, () => WHOLE).fitNew(store.get(), false);
    await settle();
    expect(store.get().yearsWindow).toEqual({ first: 1961, last: 2024 });
    expect(store.get().time.date.year).toBe(2011);
  });

  it('fits wood estimates without moving a shared date before 1961', async () => {
    const store = createStore<ViewState>({
      ...start(1800),
      layers: new Set(['energy']),
      energyView: 'biomass',
    });
    windowing(store, () => WHOLE).fitNew(store.get(), false);
    await settle();
    expect(store.get().yearsWindow).toEqual({ first: 1800, last: 2025 });
    expect(store.get().time.date.year).toBe(1800);
  });

  it('fits the whole electricity record on a shared link', async () => {
    const store = createStore<ViewState>({
      ...start(1940),
      layers: new Set(['energy']),
      energyView: 'electricity',
    });
    windowing(store, () => WHOLE).fitNew(store.get(), false);
    await settle();
    expect(store.get().yearsWindow).toEqual({ first: 1900, last: 2025 });
  });

  it('fits a country record on entry and preserves a narrower zoom within it', () => {
    const store = createStore(start(2026));
    const bar = windowing(store, () => WHOLE);
    const step = vi.fn();
    const span = { first: 1990, last: 2024 };
    bar.visit(2024, span, step);
    expect(store.get().yearsWindow).toEqual(span);
    expect(step).toHaveBeenCalledOnce();
    bar.set({ first: 2000, last: 2015 });
    bar.visit(2010, span, step);
    expect(store.get().time.date.year).toBe(2010);
    expect(store.get().yearsWindow?.first).toBe(2000);
    bar.visit(1990, span, step);
    expect(store.get().yearsWindow).toEqual(span);
    bar.visit(1991, undefined, step);
    expect(store.get().time.date.year).toBe(1991);
    expect(step).toHaveBeenCalledTimes(2);
  });

  it('Given no window, or one past the track, Then the whole track or the window held to it', () => {
    const store = createStore(start(2026));
    const bar = windowing(store, () => WHOLE);
    expect(bar.shown(store.get())).toEqual(WHOLE);
    expect(bar.shown({ ...store.get(), yearsWindow: { first: 1854, last: 2026 } })).toEqual({
      first: 1854,
      last: 2026,
    });
    expect(bar.shown({ ...store.get(), yearsWindow: { first: -20000, last: 3000 } })).toEqual(
      WHOLE,
    );
  });

  it('Given a window picked, Then kept, the year moved into it if outside; the whole track is none', () => {
    const store = createStore(start(1500));
    const bar = windowing(store, () => WHOLE);
    bar.set({ first: 1854, last: 2026 });
    expect(store.get().yearsWindow).toEqual({ first: 1854, last: 2026 });
    expect(store.get().time.date.year).toBe(2026);
    bar.set({ first: 1900, last: 2026 });
    expect(store.get().time.date.year).toBe(2026);
    bar.set(null);
    expect(store.get().yearsWindow).toBeNull();
  });

  it('Given a layer with a span turned on, Then the bar fits it and the year shown, never moving it', async () => {
    const store = createStore(start(1500));
    const bar = windowing(store, () => WHOLE);
    bar.fitNew(store.get(), false); // a link's first showing: nothing fitted
    await settle();
    expect(store.get().yearsWindow).toBeNull();
    const on = { ...store.get(), layers: withLayer(store.get().layers, 'enso', true) };
    store.set(on);
    bar.fitNew(on, false);
    await settle();
    expect(store.get().yearsWindow).toEqual({ first: 1500, last: 2026 });
    expect(store.get().time.date.year).toBe(1500);
  });

  it('Given a link to a curve that reads over its own years alone, Then the bar opens on them, but keeps years the link names (#2245)', async () => {
    const link = (layer: 'warming' | 'enso', yearsWindow: ViewState['yearsWindow']) => {
      const state = { ...start(2016), layers: withLayer(start(2016).layers, layer, true) };
      const store = createStore<ViewState>({ ...state, yearsWindow });
      windowing(store, () => ({ first: WHOLE.first, last: 2100 })).fitNew(store.get(), false);
      return store;
    };
    const named = { first: 1900, last: 2020 };
    const [warming, kept, enso] = [
      link('warming', null),
      link('warming', named),
      link('enso', null),
    ];
    await settle();
    expect(warming.get().yearsWindow).toEqual({ first: 1850, last: 2099 });
    expect(kept.get().yearsWindow).toEqual(named);
    expect(enso.get().yearsWindow).toBeNull();
  });

  it('keeps an explicit range on the first curve, even when its record is shorter', async () => {
    const yearsWindow = { first: 1750, last: 2100 };
    const store = createStore<ViewState>({ ...start(2075), layers: new Set(), yearsWindow });
    const bar = windowing(store, () => ({ first: -9699, last: 2100 }));
    bar.fitNew(store.get(), false);
    store.set({ ...store.get(), layers: new Set(['warming']) });
    bar.fitNew(store.get(), false);
    await settle();
    expect(store.get().yearsWindow).toEqual(yearsWindow);
    expect(store.get().time.date.year).toBe(2075);
  });

  it('keeps the years under comparison when adding Carbon-14, even though its record goes back much further', async () => {
    const yearsWindow = { first: 1750, last: 2100 };
    const layers = new Set(['warming', 'air'] as const);
    const store = createStore<ViewState>({ ...start(2075), layers, yearsWindow });
    const bar = windowing(store, () => ({ first: -9699, last: 2100 }));
    bar.fitNew(store.get(), false);
    store.set({ ...store.get(), layers: withLayer(layers, 'radiocarbon', true) });
    bar.fitNew(store.get(), false);
    await settle();
    expect(store.get().yearsWindow).toEqual(yearsWindow);
    expect(store.get().time.date.year).toBe(2075);
  });

  it('Given layers turned on while playing, in deep time, or without spans, Then no fit', async () => {
    const store = createStore(start(2000));
    const bar = windowing(store, () => WHOLE);
    bar.fitNew(store.get(), false);
    const add = (state: ViewState, layer: 'enso' | 'rocks' | 'warming'): ViewState => ({
      ...state,
      layers: withLayer(state.layers, layer, true),
    });
    bar.fitNew(add(store.get(), 'enso'), true);
    bar.fitNew({ ...add(store.get(), 'warming'), ma: 1 }, false);
    bar.fitNew(add(store.get(), 'rocks'), false);
    await settle();
    expect(store.get().yearsWindow).toBeNull();
  });

  it('Given a window, Then its speeds by level, and where playing starts', () => {
    const store = createStore<ViewState>({
      ...start(2026),
      yearsWindow: { first: 1854, last: 2026 },
    });
    const bar = windowing(
      store,
      () => WHOLE,
      () => ({ year: 2026, month: 6 }),
    );
    const { speeds, speed } = bar.speeds(store.get(), 'fast');
    expect(speeds.map(({ label }) => label)).toEqual(['2 months/s', '1 yr/s', '10 yr/s']);
    expect(speed.label).toBe('10 yr/s');
    // None picked: El Niño's years start slow (#984).
    expect(bar.speeds(store.get(), null).speed.label).toBe('2 months/s');
    // In June 2026, today's month: the end, so it starts again from January 1854.
    expect(bar.start(store.get())?.date).toMatchObject({ year: 1854, month: 1 });
    expect(bar.start({ ...store.get(), time: start(1900).time })).toBeNull();
    expect(bar.start({ ...store.get(), time: start(1500).time })?.date.year).toBe(1854);
  });

  it('Given a slow speed under a year a second, Then month by month, stopping at today’s month', () => {
    const narrow = { first: 2016, last: 2026 };
    const bar = windowing(
      createStore(start(2026)),
      () => WHOLE,
      () => ({ year: 2026, month: 6 }),
    );
    const head = yearPlayhead();
    const may = (year: number, month: number): ViewState => {
      const base = start(year);
      return {
        ...base,
        yearsWindow: narrow,
        time: { ...base.time, date: { ...base.time.date, month } },
      };
    };
    // Ten years: slow is a month a second; a second moves a month on.
    const next = bar.step(may(2020, 5), 'slow', 0.25, head);
    expect(next).toEqual({ time: null, done: false });
    const later = bar.step(may(2020, 5), 'slow', 0.25, head);
    expect(later.time).toBeNull();
    bar.step(may(2020, 5), 'slow', 0.25, head);
    const moved = bar.step(may(2020, 5), 'slow', 0.25, head);
    expect(moved.time?.date).toMatchObject({ year: 2020, month: 6 });
    const end = bar.step(may(2026, 5), 'slow', 0.25, yearPlayhead());
    expect(end.done).toBe(false);
    const last = bar.step(may(2026, 6), 'slow', 0.25, yearPlayhead());
    expect(last).toEqual({ time: null, done: true });
    // Before year 0, months still count up: December 2 BCE (year -1) then January 1 BCE.
    const bce = windowing(createStore(start(0)), () => WHOLE).step(
      { ...may(-1, 12), yearsWindow: { first: -9, last: 1 } },
      'slow',
      0.25,
      (() => {
        const ahead = yearPlayhead();
        ahead.step(-1 * 12 + 11, 1, 0.25, 100);
        ahead.step(-1 * 12 + 11, 1, 0.25, 100);
        ahead.step(-1 * 12 + 11, 1, 0.25, 100);
        return ahead;
      })(),
    );
    expect(bce.time?.date).toMatchObject({ year: 0, month: 1 });
  });

  it('Given a speed of years a second, Then year by year, stopping at the window’s end', () => {
    const bar = windowing(
      createStore(start(2000)),
      () => WHOLE,
      () => ({ year: 2026, month: 6 }),
    );
    const state = { ...start(1000), yearsWindow: { first: 1000, last: 1100 } };
    // A hundred years fast: 5 yr/s, so a quarter-second moves a year on.
    const moved = bar.step(state, 'fast', 0.25, yearPlayhead());
    expect(moved.time?.date.year).toBe(1001);
    expect(moved.done).toBe(false);
    const end = bar.step({ ...state, time: start(1099).time }, 'fast', 0.25, yearPlayhead());
    expect(end).toMatchObject({ done: true });
    expect(end.time?.date.year).toBe(1100);
  });

  it('Given a layer with years of its own on, Then playing brings no borders or ways of life', () => {
    expect(travelBrings(new Set())).toEqual(['empires', 'ways']);
    expect(travelBrings(new Set(['empires'] as const))).toEqual(['ways']);
    expect(travelBrings(new Set(['enso'] as const))).toEqual([]);
    // Their fills would hide a map that colours the whole globe (#2182).
    expect(travelBrings(new Set(['temperature'] as const))).toEqual([]);
    expect(travelBrings(new Set(['futures'] as const))).toEqual([]);
    expect(travelBrings(new Set(['nightLights'] as const))).toEqual([]);
    expect(travelBrings(new Set(['fertiliser'] as const))).toEqual([]);
    expect(travelBrings(new Set(['groundwater'] as const))).toEqual([]);
    expect(travelBrings(new Set(['fishing'] as const))).toEqual([]);
    expect(travelBrings(new Set(['builtUp'] as const))).toEqual([]);
    expect(travelBrings(new Set(['oceanAcidity'] as const))).toEqual([]);
    expect(travelBrings(new Set(['landWater'] as const))).toEqual([]);
    expect(travelBrings(new Set(['haze'] as const))).toEqual([]);
    expect(travelBrings(new Set(['forestLoss'] as const))).toEqual([]);
    expect(travelBrings(new Set(['farmland'] as const))).toEqual([]);
    expect(travelBrings(new Set(['rocks', 'warming'] as const))).toEqual([]);
    // Whose mines they were is worth seeing beside the lead they left (#2079).
    expect(travelBrings(new Set(['ancientMining'] as const))).toEqual(['empires', 'ways']);
  });
});

describe('a bar that runs on past today (#2179)', () => {
  const TO_2100 = { first: -9699, last: 2100 };
  const june = (): { year: number; month: number } => ({ year: 2026, month: 6 });
  const era = { first: 1750, last: 2100 };

  it('Given a window that holds today, When picked from a year outside it, Then today, not its end', () => {
    const store = createStore(start(1500));
    const bar = windowing(store, () => TO_2100, june);
    bar.set(era);
    expect(store.get().yearsWindow).toEqual(era);
    expect(store.get().time.date.year).toBe(2026);
    // All of it ahead: its first year. All of it behind: its last, as ever.
    bar.set({ first: 2050, last: 2100 });
    expect(store.get().time.date.year).toBe(2050);
    bar.set({ first: 1800, last: 1900 });
    expect(store.get().time.date.year).toBe(1900);
  });

  it('Given today, When Play is pressed, Then from the window’s start; from any other year, on from there', () => {
    const at = (year: number, month: number): ViewState => {
      const base = start(year);
      return {
        ...base,
        yearsWindow: era,
        time: { ...base.time, date: { ...base.time.date, month } },
      };
    };
    const bar = windowing(createStore(at(2026, 6)), () => TO_2100, june);
    expect(bar.start(at(2026, 6))?.date).toMatchObject({ year: 1750, month: 1 });
    expect(bar.start(at(2000, 6))).toBeNull();
    // Past today it plays on to 2100, and at 2100's end starts again.
    expect(bar.start(at(2027, 6))).toBeNull();
    expect(bar.start(at(2026, 7))).toBeNull();
    expect(bar.start(at(2100, 12))?.date.year).toBe(1750);
    // A window that starts today has no years behind to tell first.
    expect(bar.start({ ...at(2026, 6), yearsWindow: { first: 2026, last: 2100 } })).toBeNull();
  });

  it('Given play through today, Then it does not stop there: only at the window’s last December', () => {
    const state: ViewState = { ...start(2026), yearsWindow: era };
    const bar = windowing(createStore(state), () => TO_2100, june);
    // 350 years at medium: years a second, so today is passed within a step.
    const through = bar.step(state, 'fast', 1, yearPlayhead());
    expect(through.done).toBe(false);
    expect(through.time?.date.year).toBeGreaterThan(2026);
    const end = bar.step({ ...state, time: start(2099).time }, 'fast', 1, yearPlayhead());
    expect(end).toMatchObject({ done: true });
    expect(end.time?.date.year).toBe(2100);
  });
});

describe('sliding the Years bar’s window (#749)', () => {
  it('Given a window, When slid, Then it moves along the track, its width kept, the year kept', () => {
    const store = createStore<ViewState>({
      ...start(1500),
      yearsWindow: { first: 1400, last: 1600 },
    });
    const bar = windowing(store, () => WHOLE);
    bar.pan(0.25);
    expect(store.get().yearsWindow).toEqual({ first: 1450, last: 1650 });
    expect(store.get().time.date.year).toBe(1500);
    // Past the track's end it stops there.
    bar.pan(10);
    expect(store.get().yearsWindow).toEqual({ first: 1826, last: 2026 });
  });

  it('Given a window slid past the year, Then the year is carried at the nearer end', () => {
    const store = createStore<ViewState>({
      ...start(1450),
      yearsWindow: { first: 1400, last: 1600 },
    });
    const bar = windowing(store, () => WHOLE);
    bar.pan(0.5);
    expect(store.get().yearsWindow).toEqual({ first: 1500, last: 1700 });
    expect(store.get().time.date.year).toBe(1500);
  });

  it('Given nudges too small to move a decade a whole year, Then they add up until it moves', () => {
    const store = createStore<ViewState>({
      ...start(1505),
      yearsWindow: { first: 1500, last: 1510 },
    });
    const bar = windowing(store, () => WHOLE);
    bar.pan(0.03);
    expect(store.get().yearsWindow).toEqual({ first: 1500, last: 1510 });
    bar.pan(0.03);
    expect(store.get().yearsWindow).toEqual({ first: 1501, last: 1511 });
  });
});

describe('one clock for societal energy', () => {
  function energy(
    year: number,
    energyView: ViewState['energyView'],
    first: number,
    last: number,
  ): ViewState {
    return {
      ...start(year),
      energyView,
      layers: new Set(['energy', 'empires']),
      yearsWindow: { first, last },
    };
  }
  const bar = windowing(createStore(start(2024)), () => WHOLE);
  it('keeps the fitted industrial dates when Explore adds both energy and borders', async () => {
    const store = createStore(start(2024));
    const track = windowing(store, () => WHOLE);
    track.fitNew(store.get(), false);
    store.set({ ...energy(1850, 'societies', 1800, 1969), explore: 'industrial-energy' });
    track.fitNew(store.get(), false);
    await settle();
    expect(store.get().yearsWindow).toEqual({ first: 1800, last: 1969 });
  });
  it('restores a manual time window after a visit to fuel extraction', async () => {
    const origin = energy(1850, 'societies', 1840, 1900);
    const store = createStore(origin);
    const track = windowing(store, () => WHOLE);
    track.fitNew(origin, false);
    track.fitNew(
      { ...origin, layers: new Set(['extraction']), energyChapter: 'extraction' },
      false,
    );
    track.fitNew(origin, false);
    await settle();
    expect(store.get().yearsWindow).toEqual(origin.yearsWindow);
  });
  it('plays whole years, honours the chosen level and leaves monthly comparisons alone', () => {
    const state = energy(2023, 'societies', 1990, 2024);
    const head = yearPlayhead();
    expect(bar.speeds(state, null).speed.label).toBe('1 yr/s');
    expect(bar.speeds(state, 'slow').speed.label).toBe('0.5 yr/s');
    expect(bar.speeds(state, 'fast').speed.label).toBe('2 yr/s');
    for (let i = 0; i < 3; i++) expect(bar.step(state, null, 0.25, head).time).toBeNull();
    const end = bar.step(state, null, 0.25, head);
    expect(end.done).toBe(true);
    expect(end.time?.date).toMatchObject({ year: 2024, month: 6 });
    expect(bar.start(energy(2024, 'countries', 1990, 2024))?.date.year).toBe(1990);
    expect(bar.speeds({ ...state, layers: new Set(['energy', 'enso']) }, null).speed.label).toBe(
      '1 month/s',
    );
    expect(bar.speeds(energy(1915, 'societies', 1800, 1969), null).speed.label).toBe('4 yr/s');
    expect(bar.speeds(energy(2024, 'planet', 1965, 2025), null).speed.label).toBe('2 yr/s');
    expect(bar.speeds(energy(2024, 'world', 1965, 2025), null).speed.label).toBe('2 yr/s');
    expect(bar.speeds(energy(2024, 'societies', -9699, 2026), null).speed.label).toBe('100 yr/s');
  });
  it('follows dated stops without filling gaps and replays inside the zoom', () => {
    const state = energy(101, 'societies', 99, 110);
    expect(bar.start(state)).toBeNull();
    expect(bar.speeds(state, null).speed.label).toBe('1 stop/s');
    expect(bar.playable(state)).toEqual({ first: 100, last: 105 });
    const head = yearPlayhead();
    expect(bar.step(state, 'fast', 0.25, head).time).toBeNull();
    const next = bar.step(state, 'fast', 0.25, head);
    expect(next.time?.date.year).toBe(105);
    expect(next.done).toBe(true);
    expect(bar.start(energy(105, 'societies', 99, 110))?.date.year).toBe(100);
    expect(bar.speeds(energy(49, 'societies', 40, 60), null).speed.label).toBe('1 month/s');
  });
  it.each([
    [100, 'societies', -60, 200],
    [850, 'societies', 600, 900],
    [1700, 'societies', 1700, 1800],
    [1914, 'societies', 1800, 1969],
    [1975, 'societies', 1949, 2025],
    [2020, 'accounts', 1949, 2025],
    [1990, 'planet', 1965, 2025],
  ] as const)('fits direct entry in %s to the active record', async (year, view, first, last) => {
    const store = createStore<ViewState>({
      ...start(year),
      layers: new Set(['energy']),
      energyView: view,
    });
    windowing(store, () => WHOLE).fitNew(store.get(), false);
    await settle();
    expect(store.get().yearsWindow).toEqual({ first, last });
  });
});
