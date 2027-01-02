// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { loadMinedLand } from '../../../data/minedLand';
import { openMineOutlines } from '../../../data/mineOutlines';
import countries from '../../../../public/data/extraction/minerals-by-country.json';
import world from '../../../../public/data/extraction/minerals.json';
import { activeLayers } from '../../../state/activeLayers';
import { defaultViewState, withLayer, type ViewState } from '../../../state/viewState';
import { astronomicalYear } from '../../../time/year';
import type { MarkerCardContent } from '../../../ui/markerCard';
import type { FeatureContext } from '../../feature';
import { curvePicker, type CurveChoices, type CurvePickerView } from '../curvePicker';
import { cubesLayer } from './cubes/cubesLayer';
import { testExtraction } from '../testExtraction';
import type { MetalId } from '../../../data/metals';
import type { MetalLights } from '../../../state/slices/extraction';
import { mountMetals } from './body';
import { testLand, testSquare } from './testLand';
import { sourcesTold } from '../sourcesTold';

vi.mock('../sourcesTold');
vi.mock('../curvePicker', () => ({ curvePicker: vi.fn(() => vi.fn()) }));
vi.mock('../../../data/minedLand', () => ({ loadMinedLand: vi.fn() }));
vi.mock('../../../data/mineOutlines', () => ({ openMineOutlines: vi.fn() }));
vi.mock('./cubes/cubesLayer', () => ({ cubesLayer: vi.fn(() => vi.fn()), STEP_DOWN: 'Down' }));

const off = defaultViewState(new Date('2025-06-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'metals', true) };
const inYear = (year: number, state = on): ViewState => ({
  ...state,
  time: { ...state.time, date: { ...state.time.date, year: astronomicalYear(year) } },
});

afterEach(() => {
  vi.clearAllMocks();
});

function mounted(failing = '') {
  // In the order the body adds them.
  const drawn = {
    halo: [] as unknown[],
    lights: [] as unknown[],
    unknown: [] as unknown[],
    cleared: [] as unknown[],
    regrown: [] as unknown[],
    outlines: [] as unknown[],
    picker: [] as unknown[],
    cubes: [] as unknown[],
  };
  const added = Object.values(drawn);
  const fetched: string[] = [];
  const refresh = vi.fn();
  const change = vi.fn();
  const cardShown = vi.fn<(card: MarkerCardContent) => void>();
  const sourcesKept = vi.fn();
  // What is told is `sourcesTold.dom.test.ts`'s; here, only whose sources they are.
  vi.mocked(sourcesTold).mockImplementation((_by, _tell, card) => ({
    show() {
      const content = card();
      if (content !== null) cardShown(content);
    },
    open: () => false,
    keep: sourcesKept,
  }));
  const notify = vi.fn();
  const zoomTo = vi.fn();
  const rowAdded = vi.fn();
  const context = {
    base: '/',
    fetchJson(url: string) {
      fetched.push(url);
      if (failing !== '' && url.endsWith(failing)) return Promise.reject(new Error('offline'));
      const body = url.includes('by-country')
        ? countries
        : url.includes('minerals')
          ? world
          : testExtraction();
      return Promise.resolve(new Response(JSON.stringify(body)));
    },
    globe: {
      addLayer: () => {
        const list = added.shift() ?? [];
        return { update: (input: unknown) => list.push(input) };
      },
    },
    notify,
    refresh,
    camera: { zoomTo },
    cards: { tell: vi.fn() },
    overPage: { add: rowAdded },
    change,
  } as unknown as FeatureContext<'camera' | 'cards' | 'overPage'>;
  const shown = mountMetals(context);
  const [, choices, over] = vi.mocked(curvePicker).mock.calls[0] ?? [];
  over?.(document.createElement('div'));
  const [door] = vi.mocked(cubesLayer).mock.calls[0] ?? [];
  if (door === undefined) throw new Error('no cubes');
  return {
    door,
    notify,
    shown,
    drawn,
    fetched,
    refresh,
    change,
    cardShown,
    sourcesKept,
    zoomTo,
    rowAdded,
    choices: choices as unknown as CurveChoices<MetalId, MetalLights>,
  };
}

/** Shown at a year, its three files loaded. */
async function loaded(state: ViewState, failing = '') {
  const all = mounted(failing);
  all.shown.show?.(state, 0);
  await vi.waitFor(() => {
    expect(all.refresh).toHaveBeenCalledTimes(3);
  });
  all.shown.show?.(state, 0);
  return all;
}

describe('metals, the feature’s body (#2075)', () => {
  it('draws, says and fetches nothing while its layer is off', () => {
    const { shown, drawn, fetched } = mounted();
    shown.show?.(off, 0);
    expect(Object.values(drawn)).toEqual(Array.from({ length: 8 }, () => [null]));
    expect(shown.said?.()).toBeNull();
    expect(shown.brief?.()).toBeNull();
    expect(fetched).toEqual([]);
    expect(shown.load?.()).toBeNull();
  });

  it('says it is loading, then shows copper’s halo, lights and list for the year', async () => {
    const all = mounted();
    all.shown.show?.(inYear(1975), 0);
    expect(all.shown.said?.()).toBe('Loading the record…');
    expect(all.shown.load?.()).toEqual({ state: 'loading' });
    expect(all.fetched).toEqual([
      '/data/extraction/minerals.json',
      '/data/extraction/minerals-by-country.json',
      '/data/extraction/fossil-co2.json',
    ]);
    expect(all.rowAdded).toHaveBeenCalledWith(expect.anything(), 'years');
    await vi.waitFor(() => {
      expect(all.refresh).toHaveBeenCalledTimes(3);
    });
    all.shown.show?.(inYear(1975), 0);
    expect(all.shown.load?.()).toBeNull();
    expect(all.drawn.halo.at(-1)).toMatchObject({ year: 1975, ahead: null });
    const lights = all.drawn.lights.at(-1) as { producers: { name: string }[]; glints: unknown[] };
    expect(lights.producers[0]?.name).toBe('Chile');
    expect(lights.glints).toHaveLength(2);
    expect(all.drawn.picker.at(-1)).toMatchObject({
      picked: 'copper',
      evidence: 'Copper 1975 · Countries 2024 · Mine reports from 2005',
    });
    expect(all.shown.brief?.()?.short).toBe('lights as in 2024');
    expect(all.shown.said?.()).toMatch(/^In 1975 the world mined 6\.7 million tonnes of copper\./);
    // Another year with the same lights keeps the same names; another metal gives its own.
    all.shown.show?.(inYear(1976), 0);
    const next = all.drawn.lights.at(-1) as { producers: unknown };
    expect(next.producers).toBe(lights.producers);
    all.shown.show?.({ ...inYear(1976), metal: 'gold' }, 0);
    const gold = all.drawn.lights.at(-1) as { producers: { name: string }[] };
    expect(gold.producers[0]?.name).toBe('China');
  });

  it('steps down to the cubes and back through the link, the globe’s drawings put away', async () => {
    const { shown, drawn, choices, door, change, notify, cardShown } = await loaded(inYear(1975));
    expect(drawn.cubes.at(-1)).toMatchObject({ metal: 'copper', year: 1975, open: false });
    expect(drawn.picker.at(-1)).toMatchObject({ door: true });
    expect(choices.door?.label).toBe('Down');
    const after = (call: number, state: ViewState) =>
      (change.mock.calls[call]?.[0] as (state: ViewState) => ViewState)(state);
    choices.door?.open();
    const down = after(0, inYear(2040));
    expect(down.metalsAs).toBe('cubes');
    shown.show?.(down, 0);
    expect([drawn.halo.at(-1), drawn.lights.at(-1)]).toEqual([null, null]);
    // The record ends in 2025: the cubes grow no further.
    expect(drawn.cubes.at(-1)).toMatchObject({ metal: 'copper', year: 2025, open: true });
    const list = drawn.picker.at(-1) as { door?: boolean; rows: { value: string }[] };
    expect(list.door).toBeUndefined();
    expect(list.rows.map(({ value }) => value)).toContain('460 m');
    expect(shown.said?.()).toMatch(
      /^By 2025, as one solid cube at true size: Copper: 460 m a side/,
    );
    expect(shown.brief?.()?.short).toBe('cubes on a made-up plain');
    door.go(false);
    expect(after(1, down).metalsAs).toBe('globe');
    door.pick('gold');
    expect(after(2, down).metal).toBe('gold');
    choices.sources();
    expect(JSON.stringify(cardShown.mock.calls[0]?.[0].facts)).toContain(
      '8.96 tonnes a cubic metre',
    );
    door.notify('No cubes');
    expect(notify).toHaveBeenCalledWith('No cubes');
  });

  it('picks a metal through the link, and tells of its sources', async () => {
    const { choices, change, cardShown, sourcesKept, shown } = await loaded(on);
    choices.pick('gold');
    const changed = (change.mock.calls[0]?.[0] as (state: ViewState) => ViewState)(on);
    expect(changed.metal).toBe('gold');
    choices.sources();
    const [copper] = cardShown.mock.calls[0] ?? [];
    expect(copper?.title).toBe('Copper: sources');
    expect(copper?.links.map(({ href }) => href)).toContain('https://doi.org/10.3133/ds140');
    shown.show?.({ ...on, metal: 'cobalt' }, 0);
    choices.sources();
    const [cobalt] = cardShown.mock.calls[1] ?? [];
    expect(sourcesKept).toHaveBeenLastCalledWith('cobalt countries');
    const said = JSON.stringify(cobalt?.facts);
    expect(said).toContain('Leaves out the Soviet Union before 1961.');
    expect(said).toContain('no mine in the list reports cobalt');
    expect(cobalt?.links.map(({ href }) => href)).not.toContain(
      'https://doi.org/10.5281/zenodo.7369478',
    );
  });

  it('turns its lights to the land mines took, through the link, and fetches it only then (#2078)', async () => {
    vi.mocked(loadMinedLand).mockResolvedValue(testLand());
    const { shown, drawn, choices, change, refresh, cardShown } = await loaded(inYear(2022));
    expect(drawn.picker.at(-1)).toMatchObject({ side: 'countries', key: [] });
    expect(loadMinedLand).not.toHaveBeenCalled();
    choices.lights?.pick('land');
    const turn = change.mock.calls[0]?.[0] as (state: ViewState) => ViewState;
    const onLand = turn(inYear(2022));
    expect(onLand.metalLights).toBe('land');
    shown.show?.(onLand, 0);
    // Until the file comes, neither the countries' lights nor the land's.
    expect(drawn.cleared.at(-1)).toBeNull();
    expect(drawn.lights.at(-1)).toMatchObject({ glows: [], producers: [] });
    expect(shown.load?.()).toEqual({ state: 'loading' });
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(4);
    });
    shown.show?.(onLand, 0);
    expect(shown.load?.()).toBeNull();
    expect(drawn.cleared.at(-1)).toMatchObject({ adds: false });
    expect(drawn.unknown.at(-1)).not.toBeNull();
    const lights = drawn.lights.at(-1) as { producers: { name: string }[]; glints: unknown[] };
    expect(lights.producers.map(({ name }) => name)).toEqual(['China', 'Chile']);
    expect(lights.glints).toHaveLength(2);
    expect(drawn.picker.at(-1)).toMatchObject({
      side: 'land',
      note: 'Tonnes a year in 2022. Lights: 80 km² cleared for mines of every kind, 1985 to 2022. Zoom in for the largest mines’ outlines. Mines named: those that reported the most ore.',
    });
    expect(shown.said?.()).toMatch(
      /copper\..* Most of it: China 82%, Chile 18%\. Seen green again .* km²\. Of the mines that report their ore, the most: /,
    );
    expect(shown.brief?.()).toBeNull();
    choices.sources();
    expect(JSON.stringify(cardShown.mock.calls[0]?.[0].facts)).toContain('CC BY-SA 4.0');
    // Earlier, only what has a date; before the record, nothing, and the chip says so.
    shown.show?.({ ...inYear(2008), metalLights: 'land' }, 0);
    expect(drawn.unknown.at(-1)).toBeNull();
    expect(drawn.picker.at(-1)).toMatchObject({
      evidence: 'Copper 2008 · All mined land 2005 · Mine reports from 2005',
    });
    shown.show?.({ ...inYear(1950), metalLights: 'land' }, 0);
    expect(drawn.cleared.at(-1)).toBeNull();
    expect(shown.brief?.()?.short).toBe('mined land from 1985');
    expect(drawn.picker.at(-1)).toMatchObject({
      evidence: 'Copper 1950 · Land lights from 1990 · Mine reports from 2005',
    });
    // Past the record keep the loaded land lit and take a deliberate step back to the figure.
    const future: ViewState = {
      ...inYear(2050, onLand),
      location: { latitude: -20, longitude: -70 },
      yearsWindow: { first: 1750, last: 2100 },
    };
    shown.show?.(future, 0);
    const picker = drawn.picker.at(-1) as CurvePickerView<MetalId, MetalLights>;
    expect(picker.evidence).toBe(
      'Copper record ends 2025 · All mined land 2022 · Mine reports from 2005',
    );
    expect(drawn.cleared.at(-1)).not.toBeNull();
    expect(drawn.halo.at(-1)).toMatchObject({ ahead: null });
    expect(picker.returnTo?.label).toBe('Go to 2025');
    expect(activeLayers(future).find(({ layer }) => layer === 'metals')?.goTo?.year).toBe(2025);
    picker.returnTo?.go();
    expect(change).toHaveBeenLastCalledWith(expect.any(Function), 'step');
    const jump = change.mock.lastCall?.[0] as (state: ViewState) => ViewState;
    const returned = jump(future);
    expect(returned).toEqual(inYear(2025, future));
    expect(jump({ ...future, yearsWindow: { first: 2040, last: 2050 } }).yearsWindow).toBeNull();
    shown.show?.(returned, 0);
    expect(drawn.picker.at(-1)).toMatchObject({
      evidence: 'Copper 2025 est. · All mined land 2022 · Mine reports from 2005',
    });
    expect(drawn.picker.at(-1)).not.toHaveProperty('returnTo');
    // Down among the cubes there is no ground to light, nor lights to switch.
    shown.show?.({ ...onLand, metalsAs: 'cubes' }, 0);
    expect(drawn.cleared.at(-1)).toBeNull();
    expect((drawn.picker.at(-1) as { side?: string }).side).toBeUndefined();
  });

  it('shows the largest mines’ outlines close over them, and says what they are (#2078)', async () => {
    vi.mocked(loadMinedLand).mockResolvedValue(testLand());
    vi.mocked(openMineOutlines).mockResolvedValue({
      has: () => true,
      read: (name) => Promise.resolve(testSquare(name)),
    });
    const { shown, drawn, refresh } = await loaded(inYear(2022));
    const afar: ViewState = { ...inYear(2022), metalLights: 'land' };
    const near = (distance: number, state = afar): ViewState => ({
      ...state,
      camera: {
        ...state.camera,
        target: { ...state.camera.target, latitude: -30, longitude: -70 },
        distance,
      },
    });
    shown.show?.(afar, 0);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(4);
    });
    shown.show?.(near(1.6), 0);
    expect(drawn.outlines.at(-1)).toBeNull();
    expect(openMineOutlines).not.toHaveBeenCalled();
    shown.show?.(near(1.05), 0);
    expect(shown.load?.()).toEqual({ state: 'loading' });
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(5);
    });
    shown.show?.(near(1.05), 0);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(6);
    });
    shown.show?.(near(1.05), 0);
    expect(shown.load?.()).toBeNull();
    expect(drawn.outlines.at(-1)).toMatchObject({ squares: [{ square: 's40w080' }], over: 8 });
    expect((drawn.picker.at(-1) as { note: string }).note).toContain(
      'Outlines: the largest mines as they were by about 2020',
    );
    // The lights give way to them, and stay for the mines that have none.
    const { from } = drawn.cleared.at(-1) as { from: (distance: number) => number };
    expect([from(3), from(1.05)]).toEqual([1, 0.35]);
    // With the countries' lights there are no outlines, however close.
    shown.show?.({ ...near(1.05), metalLights: 'countries' }, 0);
    expect(drawn.outlines.at(-1)).toBeNull();
  });

  it('tells of no sources before the record has loaded', () => {
    const { choices, cardShown } = mounted();
    choices.sources();
    expect(cardShown).not.toHaveBeenCalled();
  });

  it('gives way to Extraction where a link has both on, and says so', () => {
    const { shown, drawn, fetched } = mounted();
    shown.show?.({ ...on, layers: new Set(['extraction', 'metals']) }, 0);
    expect(drawn.halo).toEqual([null]);
    expect(fetched).toEqual([]);
    expect(shown.brief?.()?.short).toBe('Extraction is on');
    expect(shown.said?.()).toContain('Turn Extraction off');
  });

  it('keeps the halo and the list where the countries fail, and says when the record does', async () => {
    const some = await loaded(on, 'minerals-by-country.json');
    expect(some.drawn.halo.at(-1)).not.toBeNull();
    expect(some.drawn.lights.at(-1)).toBeNull();
    expect(some.drawn.picker.at(-1)).toMatchObject({
      evidence: 'Copper 2025 est. · Countries unavailable',
    });
    some.shown.show?.({ ...inYear(2050), metalLights: 'land' }, 0);
    expect(loadMinedLand).not.toHaveBeenCalled();
    expect(some.drawn.picker.at(-1)).toMatchObject({
      evidence: 'Copper record ends 2025 · Land unavailable · Mine reports from 2005',
    });
    expect(some.shown.brief?.()).toBeNull();
    expect(some.shown.load?.()).toMatchObject({ state: 'failed' });
    vi.clearAllMocks();
    const none = await loaded(on, 'minerals.json');
    expect(none.drawn.halo.at(-1)).toBeNull();
    expect(none.shown.said?.()).toBe('Could not load the record.');
  });

  it('lights the countries, and the land mines took, where the list of mines fails (#2078)', async () => {
    vi.mocked(loadMinedLand).mockResolvedValue(testLand());
    const { shown, drawn, notify, refresh } = await loaded(inYear(2022), 'fossil-co2.json');
    const lights = () =>
      drawn.lights.at(-1) as { producers: { name: string }[]; glints: unknown[] };
    expect(lights().producers.map(({ name }) => name)).toContain('Chile');
    expect(lights().glints).toEqual([]);
    expect(notify).toHaveBeenCalledOnce();
    const onLand: ViewState = { ...inYear(2022), metalLights: 'land' };
    shown.show?.(onLand, 0);
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(4);
    });
    shown.show?.(onLand, 0);
    expect(lights().producers.map(({ name }) => name)).toEqual(['China', 'Chile']);
    expect(lights().glints).toEqual([]);
  });

  it('has the camera step back where the halo needs it, and return when off', async () => {
    const { shown, drawn, zoomTo } = await loaded(on);
    const { stand } = drawn.halo.at(-1) as { stand: { tell: (times: number) => void } };
    stand.tell(1.5);
    expect(zoomTo).toHaveBeenLastCalledWith(on.camera.distance * 1.5);
    shown.show?.({ ...off, camera: { ...off.camera, distance: off.camera.distance * 1.5 } }, 0);
    expect(zoomTo).toHaveBeenLastCalledWith(off.camera.distance);
  });
});
