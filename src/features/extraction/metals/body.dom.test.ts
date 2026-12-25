// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import countries from '../../../../public/data/extraction/minerals-by-country.json';
import world from '../../../../public/data/extraction/minerals.json';
import { defaultViewState, withLayer, type ViewState } from '../../../state/viewState';
import { astronomicalYear } from '../../../time/year';
import type { MarkerCardContent } from '../../../ui/markerCard';
import type { FeatureContext } from '../../feature';
import { curvePicker, type CurveChoices } from '../curvePicker';
import { cubesLayer } from './cubes/cubesLayer';
import { testExtraction } from '../testExtraction';
import type { MetalId } from '../../../data/metals';
import { mountMetals } from './body';

vi.mock('../curvePicker', () => ({ curvePicker: vi.fn(() => vi.fn()) }));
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
    picker: [] as unknown[],
    cubes: [] as unknown[],
  };
  const added = [drawn.halo, drawn.lights, drawn.picker, drawn.cubes];
  const fetched: string[] = [];
  const refresh = vi.fn();
  const change = vi.fn();
  const cardShown = vi.fn<(card: MarkerCardContent) => void>();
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
    cards: { show: cardShown, open: () => cardShown.mock.calls.length > 0 },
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
    zoomTo,
    rowAdded,
    choices: choices as unknown as CurveChoices<MetalId>,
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
    expect(drawn).toEqual({ lights: [null], halo: [null], picker: [null], cubes: [null] });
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
    expect(all.drawn.picker.at(-1)).toMatchObject({ picked: 'copper' });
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
    expect(door.busy()).toBe(false);
    choices.sources();
    expect(door.busy()).toBe(true);
    expect(JSON.stringify(cardShown.mock.calls[0]?.[0].facts)).toContain(
      '8.96 tonnes a cubic metre',
    );
    door.notify('No cubes');
    expect(notify).toHaveBeenCalledWith('No cubes');
  });

  it('picks a metal through the link, and shows its sources on a card', async () => {
    const { choices, change, cardShown, shown } = await loaded(on);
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
    const said = JSON.stringify(cobalt?.facts);
    expect(said).toContain('Leaves out the Soviet Union before 1961.');
    expect(said).toContain('no mine in the list reports cobalt');
    expect(cobalt?.links.map(({ href }) => href)).not.toContain(
      'https://doi.org/10.5281/zenodo.7369478',
    );
  });

  it('shows no card before the record has loaded', () => {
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
    expect(some.shown.brief?.()).toBeNull();
    expect(some.shown.load?.()).toMatchObject({ state: 'failed' });
    vi.clearAllMocks();
    const none = await loaded(on, 'minerals.json');
    expect(none.drawn.halo.at(-1)).toBeNull();
    expect(none.shown.said?.()).toBe('Could not load the record.');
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
