// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import record from '../../../public/data/great-acceleration.json';
import ahead from '../../../public/data/great-acceleration-paths.json';
import parts from '../../../public/data/forcing-parts.json';
import older from '../../../public/data/extraction/fuel-dug-before-1980.json';
import recent from '../../../public/data/extraction/fuel-dug.json';
import mass from '../../../public/data/extraction/human-made-mass.json';
import taken from '../../../public/data/extraction/materials-taken.json';
import stocks from '../../../public/data/extraction/material-stocks.json';
import stocksByCountry from '../../../public/data/extraction/material-stocks-by-country.json';
import pathways from '../../../public/data/ssp-pathways/index.json';

import { loadFlares } from '../../data/gasFlares';
import { loadWells } from '../../data/oilGasWells';
import { SOURCES } from '../../sources/registry';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { FeatureContext } from '../feature';
import { mountExtraction } from './body';
import { curvePicker, type CurveChoices, type CurvePickerView } from './curvePicker';
import { testFields } from './places/testFields';
import { testFlares } from './places/testFlares';
import { testWells } from './places/testWells';
import { testExtraction } from './testExtraction';
import { sourcesTold } from './sourcesTold';

vi.mock('./sourcesTold');
vi.mock('./curvePicker', { spy: true });
vi.mock('../../data/gasFlares', () => ({ loadFlares: vi.fn() }));
vi.mock('../../data/oilGasWells', () => ({ loadWells: vi.fn() }));

const off = defaultViewState(new Date('1753-06-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'extraction', true) };

/** What each file asked for holds; any other is the fossil carbon record. */
const FILES: readonly (readonly [string, unknown])[] = [
  ['fuel-dug-before-1980', older],
  ['fuel-dug', recent],
  ['fuel-fields', testFields()],
  ['ssp-pathways', pathways],
  ['forcing-parts', parts],
  ['great-acceleration-paths', ahead],
  ['great-acceleration', record],
  ['human-made-mass', mass],
  ['materials-taken', taken],
  ['material-stocks-by-country', stocksByCountry],
  ['material-stocks', stocks],
];

function fakeContext(
  options: {
    failing?: boolean;
    noPaths?: boolean;
    noCurves?: boolean;
    noDug?: boolean;
    noParts?: boolean;
    noMass?: boolean;
    noStocks?: boolean;
  } = {},
) {
  // In the order they are added to the globe.
  const drawn = {
    lights: [] as unknown[],
    halo: [] as unknown[],
    picker: [] as (CurvePickerView | null)[],
    dug: [] as unknown[],
    undated: [] as unknown[],
    dated: [] as unknown[],
    unlisted: [] as unknown[],
    yearless: [] as unknown[],
    coal: [] as unknown[],
    oil: [] as unknown[],
    gas: [] as unknown[],
    largest: [] as unknown[],
    fires: [] as unknown[],
    burners: [] as unknown[],
    built: [] as unknown[],
  };
  const added: unknown[][] = Object.values(drawn);
  const fetched: string[] = [];
  const refresh = vi.fn();
  const notify = vi.fn();
  const zoomTo = vi.fn();
  const cardShown = vi.fn();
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
  const change = vi.fn<FeatureContext<'camera'>['change']>();
  const context = {
    base: '/',
    fetchJson: (url: string) => {
      fetched.push(url);
      const [, body] = FILES.find(([name]) => url.includes(name)) ?? ['', testExtraction()];
      const failed =
        options.failing === true ||
        (body === pathways && options.noPaths === true) ||
        (body === record && options.noCurves === true) ||
        (body === parts && options.noParts === true) ||
        (body === mass && options.noMass === true) ||
        (body === stocks && options.noStocks === true) ||
        (body === recent && options.noDug === true);
      return failed
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(new Response(JSON.stringify(body)));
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
    overPage: { add: vi.fn() },
    change,
  } as unknown as FeatureContext<'camera' | 'cards' | 'overPage'>;
  return { context, drawn, fetched, refresh, notify, zoomTo, cardShown, sourcesKept, change };
}

describe('extraction, the feature’s body (#2076)', () => {
  it('draws and says nothing, and fetches nothing, while its layer is off', () => {
    const fake = fakeContext();
    const shown = mountExtraction(fake.context);
    shown.show?.(off, 0);
    for (const inputs of Object.values(fake.drawn)) expect(inputs).toEqual([null]);
    expect(shown.said?.()).toBeNull();
    expect(fake.fetched).toEqual([]);
    expect(shown.load?.()).toBeNull();
  });

  it('says it is loading, then lights the year shown and rings it with the halo', async () => {
    const fake = fakeContext();
    const shown = mountExtraction(fake.context);
    shown.show?.(on, 0);
    expect(shown.said?.()).toBe('Loading the record…');
    expect(shown.load?.()).toEqual({ state: 'loading' });
    expect(fake.fetched).toEqual([
      '/data/extraction/fossil-co2.json',
      '/data/ssp-pathways/index.json',
      '/data/great-acceleration.json',
      '/data/great-acceleration-paths.json',
      '/data/forcing-parts.json',
      '/data/extraction/materials-taken.json',
      '/data/extraction/human-made-mass.json',
    ]);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(6);
    });
    shown.show?.(on, 0);
    expect(shown.load?.()).toBeNull();
    expect(fake.drawn.lights.at(-1)).toMatchObject({ year: 1753 });
    expect(fake.drawn.halo.at(-1)).toMatchObject({ year: 1753 });
    // The halo carries on along the five paths to 2100, and says so.
    const drawn = fake.drawn.halo.at(-1) as { curve: { paths: { name: string }[] } };
    expect(drawn.curve.paths.map((path) => path.name)).toEqual([
      'Very low',
      'Low',
      'Intermediate',
      'High',
      'Very high',
    ]);
    expect(shown.said?.()).toMatch(
      /^By 1753, 60% of all the fossil CO₂ emitted to 1754 had been emitted; half of it since 1753\. From 2015 to 2100 the halo follows paths, not forecasts\./,
    );
    shown.show?.({ ...on, mode: 'sky' }, 0);
    expect(fake.drawn.halo.at(-1)).toBeNull();
  });

  it('past today, has the halo follow the path picked on the bar to the year shown (#2189)', async () => {
    const fake = fakeContext();
    const shown = mountExtraction(fake.context);
    shown.show?.(on, 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(6);
    });
    // At a year of the record nothing is followed.
    shown.show?.(on, 0);
    expect(fake.drawn.halo.at(-1)).toMatchObject({ ahead: null });
    expect(fake.drawn.picker.at(-1)).toMatchObject({
      evidence: 'Fossil CO₂ 1753 · fuel burned 1753',
    });
    expect(shown.said?.()).not.toMatch(/a scenario, not a forecast/);
    expect(shown.brief?.()).toBeNull();
    // In 2100 the record is held at its last year, and the halo follows the path in the link.
    const time = { ...on.time, date: { ...on.time.date, year: astronomicalYear(2100) } };
    const later: ViewState = { ...on, time };
    shown.show?.(later, 0);
    expect(fake.drawn.halo.at(-1)).toMatchObject({
      year: 2100,
      ahead: { year: 2100, picked: 'SSP2-4.5' },
    });
    expect(shown.said?.()).toContain(
      'In 2100 the Intermediate path gives 14.5 Gt of fossil CO₂ a year: a scenario, not a forecast.',
    );
    // The lights are no projection: the chip says they are the record's last year's.
    expect(shown.brief?.()).toMatchObject({ short: 'lights as in 1754' });
    expect(fake.drawn.picker.at(-1)).toMatchObject({
      evidence: 'Fossil CO₂ scenario 2100 · fuel burned 1754',
    });
    expect(shown.brief?.()?.full).toMatch(/^After today the lights stay as they were in 1754/);
    // Another path picked on the bar: the halo follows that one.
    shown.show?.({ ...later, climate: { ...later.climate, scenario: 'SSP5-8.5' } }, 0);
    expect(fake.drawn.halo.at(-1)).toMatchObject({ ahead: { year: 2100, picked: 'SSP5-8.5' } });
    expect(shown.said?.()).toContain('In 2100 the Very high path gives 127.8 Gt');
    // The clock runs on past the paths: the halo keeps their last year, and names it (#2061).
    const late = { ...on.time, date: { ...on.time.date, year: astronomicalYear(2126) } };
    shown.show?.({ ...on, time: late }, 0);
    expect(fake.drawn.halo.at(-1)).toMatchObject({ year: 2100, ahead: { year: 2100 } });
    expect(shown.said?.()).toContain('In 2100 the Intermediate path');
    // Off, the chip says nothing.
    shown.show?.({ ...later, mode: 'sky' }, 0);
    expect(shown.brief?.()).toBeNull();
  });

  it('holds the halo until the paths have come, so it is laid out once', async () => {
    const fake = fakeContext();
    let release: (value: Response) => void = () => undefined;
    const fetchJson = fake.context.fetchJson;
    Object.assign(fake.context, {
      fetchJson: (url: string) =>
        url.includes('ssp-pathways')
          ? new Promise<Response>((resolve) => {
              release = resolve;
            })
          : fetchJson(url),
    });
    const shown = mountExtraction(fake.context);
    shown.show?.(on, 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(5);
    });
    shown.show?.(on, 0);
    // The lights are on at once; the halo waits, and the chip still says loading.
    expect(fake.drawn.lights.at(-1)).toMatchObject({ year: 1753 });
    expect(fake.drawn.halo.at(-1)).toBeNull();
    expect(shown.load?.()).toEqual({ state: 'loading' });
    release(new Response(JSON.stringify(pathways)));
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(6);
    });
    shown.show?.(on, 0);
    expect(fake.drawn.halo.at(-1)).toMatchObject({ year: 1753 });
  });

  it('draws the record alone when the paths could not be loaded, and offers to try again', async () => {
    const fake = fakeContext({ noPaths: true });
    const shown = mountExtraction(fake.context);
    shown.show?.(on, 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(6);
    });
    shown.show?.(on, 0);
    expect(fake.drawn.halo.at(-1)).toMatchObject({ year: 1753, curve: { paths: [] } });
    expect(shown.said?.()).toBe(
      'By 1753, 60% of all the fossil CO₂ emitted to 1754 had been emitted; half of it since 1753.',
    );
    expect(shown.load?.()).toMatchObject({ state: 'failed' });
    expect(fake.notify).toHaveBeenCalledWith(expect.stringContaining('the paths to 2100'));
    const time = { ...on.time, date: { ...on.time.date, year: astronomicalYear(2050) } };
    shown.show?.({ ...on, time }, 0);
    expect(fake.drawn.picker.at(-1)).toMatchObject({
      evidence: 'Fossil CO₂ through 1754 · fuel burned 1754',
      note: '1754, from the record. The band starts from zero.',
    });
  });

  it('says when the record could not be loaded', async () => {
    const fake = fakeContext({ failing: true });
    const shown = mountExtraction(fake.context);
    shown.show?.(on, 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalled();
    });
    shown.show?.(on, 0);
    expect(shown.said?.()).toBe('Could not load the record.');
  });

  it('steps the camera back where the halo says it has too little room, and returns (#2186)', async () => {
    const fake = fakeContext();
    const shown = mountExtraction(fake.context);
    const at = (distance: number, state = on): ViewState => ({
      ...state,
      camera: { ...state.camera, distance },
    });
    shown.show?.(at(4.5), 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(6);
    });
    shown.show?.(at(4.5), 0);
    const halo = fake.drawn.halo.at(-1) as { stand: { from: number; tell(times: number): void } };
    expect(halo.stand.from).toBe(4.5);
    halo.stand.tell(1.6);
    expect(fake.zoomTo).toHaveBeenLastCalledWith(4.5 * 1.6);
    shown.show?.(at(7.2), 0);
    shown.show?.(at(7.2, off), 0);
    expect(fake.zoomTo).toHaveBeenLastCalledWith(4.5);
  });

  it('carries the curve picked in fossil CO₂’s place, the lights as they were (#2184)', async () => {
    const fake = fakeContext();
    const shown = mountExtraction(fake.context);
    const people: ViewState = { ...on, halo: 'population' };
    shown.show?.(people, 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(6);
    });
    shown.show?.(people, 0);
    expect(fake.drawn.lights.at(-1)).toMatchObject({ year: 1753 });
    const first = fake.drawn.halo.at(-1) as { curve: object };
    expect(first).toMatchObject({ curve: { id: 'population' }, year: 1753 });
    expect(shown.said?.()).toMatch(/^The halo carries People\. 1753: /);
    expect(fake.drawn.picker.at(-1)).toMatchObject({
      picked: 'population',
      note: '1753, from the record. The band starts from zero.',
    });
    // The same curve another year is the same one: nothing about it is worked out again.
    const time = { ...on.time, date: { ...on.time.date, year: astronomicalYear(1990) } };
    shown.show?.({ ...people, time }, 0);
    expect((fake.drawn.halo.at(-1) as { curve: object }).curve).toBe(first.curve);
    shown.show?.({ ...on, halo: 'co2' }, 0);
    expect(fake.drawn.halo.at(-1)).toMatchObject({ curve: { id: 'co2' } });
  });

  it('carries what the gases and aerosols do, by cause, with its key and sources (#2062)', async () => {
    const fake = fakeContext();
    const shown = mountExtraction(fake.context);
    const forcing: ViewState = { ...on, halo: 'forcing' };
    const sources = () => {
      const [, choices] = vi.mocked(curvePicker).mock.lastCall ?? [];
      (choices as CurveChoices).sources();
      return fake.cardShown.mock.lastCall?.[0] as { title: string; facts: [string, string][] };
    };
    shown.show?.(forcing, 0);
    // Until its file has loaded, the card is fossil CO₂'s, and nothing is said of a year.
    expect(sources().title).toBe('Fossil CO₂: sources');
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(6);
    });
    const time = { ...on.time, date: { ...on.time.date, year: astronomicalYear(2060) } };
    const later = { ...forcing, time, climate: { ...on.climate, scenario: 'SSP3-7.0' as const } };
    shown.show?.(later, 0);
    const first = fake.drawn.halo.at(-1) as { curve: object };
    expect(first).toMatchObject({ curve: { id: 'forcing' }, ahead: { picked: 'SSP3-7.0' } });
    expect(shown.said?.()).toContain(
      'The halo carries Gases and aerosols. 2060 · High path, +5.25 W/m² of extra heat, gases +6.48, aerosols −1.23, a scenario, not a forecast.',
    );
    const key = ['CO₂', 'Methane', 'Other gases', 'Aerosols'].map((name) => ({ name }));
    expect(fake.drawn.picker.at(-1)).toMatchObject({ picked: 'forcing', key, bands: key });
    expect(sources().title).toBe('Gases and aerosols: sources');
    expect(sources().facts.map(([name]) => name)).toEqual([
      'The record',
      'The paths',
      'Other gases',
      'How sure',
      'How they compare',
      'Left out',
    ]);
    // Another year is the same curve, laid out once; another curve has no key of its bands.
    shown.show?.(forcing, 0);
    expect((fake.drawn.halo.at(-1) as { curve: object }).curve).toBe(first.curve);
    shown.show?.(on, 0);
    expect(fake.drawn.picker.at(-1)).not.toHaveProperty('bands');
  });

  it('says so where the gases and aerosols could not be loaded, and draws no halo', async () => {
    const fake = fakeContext({ noParts: true });
    const shown = mountExtraction(fake.context);
    const forcing: ViewState = { ...on, halo: 'forcing' };
    shown.show?.(forcing, 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(6);
    });
    shown.show?.(forcing, 0);
    expect(fake.drawn.halo.at(-1)).toBeNull();
    expect(shown.said?.()).toContain('Could not load the curve.');
    expect(fake.notify).toHaveBeenCalledWith(expect.stringContaining('what gases and aerosols do'));
    expect(fake.drawn.picker.at(-1)?.evidence).toContain('Gases and aerosols unavailable');
  });

  it('carries all we’ve made, its countries as the lights, fetched only then (#2080)', async () => {
    const fake = fakeContext();
    const shown = mountExtraction(fake.context);
    const inYear = (year: number, halo: ViewState['halo'] = 'made'): ViewState => ({
      ...on,
      halo,
      time: { ...on.time, date: { ...on.time.date, year: astronomicalYear(year) } },
    });
    const card = () => {
      const [, choices] = vi.mocked(curvePicker).mock.lastCall ?? [];
      (choices as CurveChoices).sources();
      return fake.cardShown.mock.lastCall?.[0] as { title: string; facts: [string, string][] };
    };
    shown.show?.(inYear(2000, 'co2'), 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(6);
    });
    expect(fake.fetched.filter((url) => url.includes('material-stocks'))).toEqual([]);
    shown.show?.(inYear(2000), 0);
    // The curve is on at once; the other study's line and the lights are on their way.
    expect(fake.drawn.halo.at(-1)).toMatchObject({ curve: { id: 'made', lines: [{}] } });
    expect(fake.drawn.built.at(-1)).toBeNull();
    expect(fake.drawn.lights.at(-1)).toBeNull();
    expect(shown.load?.()).toEqual({ state: 'loading' });
    expect(card().facts).toHaveLength(3);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(7);
    });
    shown.show?.(inYear(2000), 0);
    expect(shown.load?.()).toBeNull();
    expect(fake.drawn.halo.at(-1)).toMatchObject({ curve: { lines: [{}, {}] } });
    const lit = fake.drawn.built.at(-1) as { producers: { name: string }[] };
    expect(lit.producers.map(({ name }) => name).slice(0, 2)).toEqual(['USA', 'China']);
    expect(shown.said?.()).toContain('The halo carries the weight of everything people have made');
    expect(shown.said?.()).toContain('The lights show where it stands.');
    expect(card()).toMatchObject({ title: 'All we’ve made: sources' });
    expect(card().facts.map(([name]) => name)).toEqual([
      'The bands',
      'The green ring',
      'When they cross',
      'The two studies',
      'The lights',
    ]);
    // It has no switch for the fuel's lights, and a phone's key says what the white line is.
    const view = fake.drawn.picker.at(-1);
    expect(view).not.toHaveProperty('side');
    expect([view?.key?.length, view?.bands?.length]).toEqual([4, 5]);
    shown.show?.(inYear(2026), 0);
    expect(shown.brief?.()?.short).toBe('lights as in 2016');
    expect(fake.drawn.picker.at(-1)).toMatchObject({
      evidence: 'All we’ve made projected 2026 · stocks by country 2016',
    });
    shown.show?.(inYear(2050), 0);
    expect(fake.drawn.picker.at(-1)?.evidence).toBe(
      'All we’ve made projected 2037 · stocks by country 2016',
    );
    shown.show?.(inYear(1850), 0);
    expect(fake.drawn.picker.at(-1)).toMatchObject({
      evidence: 'All we’ve made from 1900 · stocks from 1900',
    });
    expect(fake.drawn.built.at(-1)).toBeNull();
    // Another curve, and the fuel's lights are back.
    shown.show?.(inYear(2000, 'population'), 0);
    expect(fake.drawn.built.at(-1)).toBeNull();
    expect(fake.drawn.lights.at(-1)).not.toBeNull();
    expect(fake.drawn.picker.at(-1)).toMatchObject({ side: 'burned' });
  });

  it('carries all we take, over the fuel’s lights, with its key and sources (#2080)', async () => {
    const fake = fakeContext();
    const shown = mountExtraction(fake.context);
    const inYear = (year: number, halo: ViewState['halo'] = 'taken'): ViewState => ({
      ...on,
      halo,
      time: { ...on.time, date: { ...on.time.date, year: astronomicalYear(year) } },
    });
    const card = () => {
      const [, choices] = vi.mocked(curvePicker).mock.lastCall ?? [];
      (choices as CurveChoices).sources();
      return fake.cardShown.mock.lastCall?.[0] as MarkerCardContent;
    };
    shown.show?.(inYear(2000), 0);
    // Until its file has loaded, the card is fossil CO₂'s.
    expect(card().title).toBe('Fossil CO₂: sources');
    expect(fake.drawn.halo.at(-1)).toBeNull();
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(6);
    });
    shown.show?.(inYear(2050), 0);
    expect(fake.drawn.halo.at(-1)).toMatchObject({ curve: { id: 'taken', totals: taken.total } });
    expect(fake.drawn.built.at(-1)).toBeNull();
    expect(fake.drawn.lights.at(-1)).not.toBeNull();
    const view = fake.drawn.picker.at(-1);
    expect(view).toMatchObject({
      picked: 'taken',
      side: 'burned',
      evidence: 'All we take through 2015 · fuel burned 1754',
    });
    expect(view?.bands).toHaveLength(4);
    expect(view?.rows[1]).toMatchObject({ id: 'taken', value: '89 Gt in 2015' });
    expect(shown.said?.()).toContain('all that people take from the land and the ground');
    expect(card().title).toBe('All we take: sources');
    const { name: label, url: href } = SOURCES.krausmannFlows;
    expect(card().links).toEqual([{ label, href }]);
    expect(card().note).toContain('state no licence');
  });

  it('says so where the weight of what we’ve made, or where it stands, could not be loaded', async () => {
    const made: ViewState = { ...on, halo: 'made' };
    const none = fakeContext({ noMass: true });
    const without = mountExtraction(none.context);
    without.show?.(made, 0);
    await vi.waitFor(() => {
      expect(none.refresh).toHaveBeenCalledTimes(7);
    });
    without.show?.(made, 0);
    expect(none.drawn.halo.at(-1)).toBeNull();
    expect(without.said?.()).toContain('Could not load the curve.');
    const fake = fakeContext({ noStocks: true });
    const shown = mountExtraction(fake.context);
    shown.show?.(made, 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(7);
    });
    shown.show?.(made, 0);
    expect(fake.drawn.halo.at(-1)).toMatchObject({ curve: { id: 'made' } });
    expect(shown.load?.()).toMatchObject({ state: 'failed' });
    expect(fake.notify).toHaveBeenCalledWith(expect.stringContaining('where what we’ve made'));
  });

  it('turns the lights to who digs the fuel up, fetched only then (#2077)', async () => {
    const fake = fakeContext();
    const shown = mountExtraction(fake.context);
    const inYear = (year: number, fuel: ViewState['fuel']): ViewState => ({
      ...on,
      fuel,
      time: { ...on.time, date: { ...on.time.date, year: astronomicalYear(year) } },
    });
    shown.show?.(inYear(1950, 'burned'), 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(6);
    });
    expect(fake.fetched.filter((url) => url.includes('fuel-dug'))).toEqual([]);
    shown.show?.(inYear(1950, 'dug'), 0);
    // Neither side's lights stand in for the other's while the files are on their way.
    expect(fake.drawn.picker.at(-1)?.evidence).toContain('loading lights…');
    expect(fake.drawn.lights.at(-1)).toBeNull();
    expect(fake.drawn.dug.at(-1)).toBeNull();
    expect(shown.load?.()).toEqual({ state: 'loading' });
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(7);
    });
    shown.show?.(inYear(1950, 'dug'), 0);
    expect(shown.load?.()).toBeNull();
    const lit = fake.drawn.dug.at(-1) as { producers: { name: string }[] };
    expect(lit.producers[0]?.name).toBe('USA');
    expect(fake.drawn.halo.at(-1)).toMatchObject({ curve: { id: 'co2' } });
    expect(fake.drawn.picker.at(-1)).toMatchObject({ side: 'dug' });
    expect(shown.said?.()).toContain('The lights show who digs fuel up.');
    expect(shown.brief?.()).toBeNull();
    shown.show?.(inYear(1850, 'dug'), 0);
    expect(fake.drawn.dug.at(-1)).toBeNull();
    expect(shown.brief?.()?.short).toBe('lights from 1900');
    expect(fake.drawn.picker.at(-1)?.evidence).toContain('digging recorded from 1900');
    expect(fake.drawn.picker.at(-1)).toMatchObject({ key: [] });
    shown.show?.(inYear(2050, 'dug'), 0);
    expect(shown.brief?.()?.short).toBe('lights as in 2025');
    expect(fake.drawn.picker.at(-1)).toMatchObject({
      evidence: 'Fossil CO₂ scenario 2050 · fuel dug up 2025',
    });
    shown.show?.(inYear(1950, 'burned'), 0);
    expect(fake.drawn.dug.at(-1)).toBeNull();
    expect(fake.drawn.lights.at(-1)).not.toBeNull();
  });

  it('says so where who digs the fuel could not be loaded, only while it is asked for', async () => {
    const fake = fakeContext({ noDug: true });
    const shown = mountExtraction(fake.context);
    shown.show?.({ ...on, fuel: 'dug' }, 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(7);
    });
    shown.show?.({ ...on, fuel: 'dug' }, 0);
    expect(shown.load?.()).toMatchObject({ state: 'failed' });
    expect(fake.notify).toHaveBeenCalledWith(expect.stringContaining('who digs the fuel'));
    expect(fake.drawn.picker.at(-1)?.evidence).toContain('lights unavailable');
    shown.show?.(on, 0);
    expect(shown.load?.()).toBeNull();
  });

  it('turns the lights to today’s fields and mines, each from its year, fetched only then (#2077)', async () => {
    const fake = fakeContext();
    const shown = mountExtraction(fake.context);
    const inYear = (year: number, fuel: ViewState['fuel']): ViewState => ({
      ...on,
      fuel,
      time: { ...on.time, date: { ...on.time.date, year: astronomicalYear(year) } },
    });
    const light = (group: 'yearless' | 'coal' | 'oil' | 'gas') => {
      const lit = fake.drawn[group].at(-1) as { light: Float32Array } | null;
      return lit === null ? null : [...lit.light].map((each) => Number(each.toFixed(2)));
    };
    shown.show?.(inYear(1960, 'burned'), 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(6);
    });
    expect(fake.fetched.filter((url) => url.includes('fuel-fields'))).toEqual([]);
    shown.show?.(inYear(1960, 'fields'), 0);
    expect(shown.load?.()).toEqual({ state: 'loading' });
    expect(fake.drawn.oil.at(-1)).toBeNull();
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(7);
    });
    shown.show?.(inYear(1960, 'fields'), 0);
    expect((['yearless', 'coal', 'oil', 'gas'] as const).map(light)).toEqual([
      null,
      [0.2, 0],
      [1],
      [0],
    ]);
    expect(fake.drawn.largest.at(-1)).toMatchObject({
      producers: [{ name: 'Ghawar' }, { name: 'Yallourn' }, { name: 'USA' }],
    });
    expect(shown.brief?.()?.short).toBe('today’s fields and mines');
    expect(fake.drawn.picker.at(-1)?.evidence).toContain('today’s fields and mines open in 1960');
    expect(shown.said?.()).toContain('Ghawar, from 1951 (Saudi Arabia)');
    // At the lists' end those of no known year show too.
    shown.show?.(inYear(2025, 'fields'), 0);
    expect(fake.drawn.picker.at(-1)?.evidence).toContain('fields and mines 2025 + undated');
    expect((['yearless', 'coal', 'oil', 'gas'] as const).map(light)).toEqual([
      [0.5, 0.05],
      [0.2, 0],
      [1],
      [0.7],
    ]);
    expect(shown.brief?.()).toBeNull();
    // Before the first of them there is nothing to light.
    shown.show?.(inYear(1800, 'fields'), 0);
    expect(fake.drawn.picker.at(-1)?.evidence).toContain('fields and mines from 1920');
    expect((['yearless', 'coal', 'oil', 'gas'] as const).map(light)).toEqual([
      null,
      null,
      null,
      null,
    ]);
    expect(fake.drawn.largest.at(-1)).toBeNull();
    shown.show?.(inYear(1960, 'burned'), 0);
    expect(light('oil')).toBeNull();
  });

  it('turns the lights to the fires at oil and gas fields, fetched only then (#2077)', async () => {
    vi.mocked(loadFlares).mockReset().mockResolvedValue(testFlares());
    const fake = fakeContext();
    const shown = mountExtraction(fake.context);
    const inYear = (year: number, fuel: ViewState['fuel']): ViewState => ({
      ...on,
      fuel,
      time: { ...on.time, date: { ...on.time.date, year: astronomicalYear(year) } },
    });
    shown.show?.(inYear(2024, 'burned'), 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(6);
    });
    expect(loadFlares).not.toHaveBeenCalled();
    shown.show?.(inYear(2024, 'places'), 0);
    expect(shown.load?.()).toEqual({ state: 'loading' });
    expect(fake.drawn.lights.at(-1)).toBeNull();
    expect(fake.drawn.fires.at(-1)).toBeNull();
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(7);
    });
    shown.show?.(inYear(2024, 'places'), 0);
    const { at, light } = fake.drawn.fires.at(-1) as { at: unknown[]; light: Float32Array };
    expect(at).toHaveLength(2);
    expect([...light]).toEqual([1, 0]);
    expect(fake.drawn.burners.at(-1)).toMatchObject({ glows: [], producers: [{ name: 'Iraq' }] });
    expect(fake.drawn.picker.at(-1)).toMatchObject({
      side: 'places',
      key: [{ name: 'gas burned off' }],
    });
    expect(shown.said?.()).toContain('4 billion cubic metres in 2024');
    // Before the satellites there is nothing to light, and the chip says from when there is.
    shown.show?.(inYear(1990, 'places'), 0);
    expect(fake.drawn.fires.at(-1)).toBeNull();
    expect(fake.drawn.burners.at(-1)).toBeNull();
    expect(fake.drawn.picker.at(-1)).toMatchObject({ key: [] });
    expect(shown.brief?.()?.short).toBe('fires from 2012');
    expect(fake.drawn.picker.at(-1)?.evidence).toContain('gas fires tracked from 2012');
    shown.show?.(inYear(2024, 'dug'), 0);
    expect(fake.drawn.fires.at(-1)).toBeNull();
  });

  it('turns the lights to the wells drilled by a year, fetched only then (#2077)', async () => {
    vi.mocked(loadWells).mockReset().mockResolvedValue(testWells());
    const fake = fakeContext();
    const shown = mountExtraction(fake.context);
    const inYear = (year: number, fuel: ViewState['fuel']): ViewState => ({
      ...on,
      fuel,
      time: { ...on.time, date: { ...on.time.date, year: astronomicalYear(year) } },
    });
    const lit = (layer: 'dated' | 'undated') =>
      (fake.drawn[layer].at(-1) as { light: Float32Array } | null)?.light;
    shown.show?.(inYear(1915, 'burned'), 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(6);
    });
    expect(loadWells).not.toHaveBeenCalled();
    shown.show?.(inYear(1915, 'wells'), 0);
    expect(shown.load?.()).toEqual({ state: 'loading' });
    expect(fake.drawn.dated.at(-1)).toBeNull();
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(7);
    });
    shown.show?.(inYear(1915, 'wells'), 0);
    expect([...(lit('dated') ?? [])]).toEqual([0.25, 0]);
    // The light is the same, not made again, until a decade is over.
    const before = lit('dated');
    shown.show?.(inYear(1916, 'wells'), 0);
    expect(lit('dated')).toBe(before);
    expect(fake.drawn.undated.at(-1)).toBeNull();
    expect(fake.drawn.unlisted.at(-1)).toMatchObject({
      producers: [{ name: 'Russia', words: ': wells not listed' }, { name: 'China' }],
    });
    expect(shown.brief?.()?.short).toBe('wells by the decade');
    expect(fake.drawn.picker.at(-1)?.evidence).toContain('wells before 1910');
    expect(fake.drawn.picker.at(-1)).toMatchObject({ side: 'wells', key: [] });
    // Those of no known date show only with all the rest, in a colour of their own.
    shown.show?.(inYear(2025, 'wells'), 0);
    expect(fake.drawn.picker.at(-1)?.evidence).toContain('wells to 2025 + undated');
    expect([...(lit('dated') ?? [])]).toEqual([1, 0]);
    expect(lit('undated')).toHaveLength(2);
    expect(fake.drawn.picker.at(-1)).toMatchObject({
      key: [{ name: 'date known' }, { name: 'date not known (27%)' }],
    });
    expect(shown.said?.()).toContain('27% have no known date');
    // Before the first of them there is nothing to light.
    shown.show?.(inYear(1800, 'wells'), 0);
    for (const layer of ['undated', 'dated', 'unlisted'] as const)
      expect(fake.drawn[layer].at(-1)).toBeNull();
    expect(shown.brief?.()?.short).toBe('wells from the 1850s');
    expect(fake.drawn.picker.at(-1)?.evidence).toContain('wells shown after the 1850s');
  });

  it('keeps fossil CO₂ where the other curves could not be loaded, and says so of them', async () => {
    const fake = fakeContext({ noCurves: true });
    const shown = mountExtraction(fake.context);
    shown.show?.({ ...on, halo: 'ch4' }, 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(6);
    });
    shown.show?.({ ...on, halo: 'ch4' }, 0);
    expect(fake.drawn.halo.at(-1)).toBeNull();
    expect(shown.said?.()).toBe('Could not load the curve.');
    expect(shown.load?.()).toMatchObject({ state: 'failed' });
    shown.show?.(on, 0);
    expect(fake.drawn.halo.at(-1)).toMatchObject({ curve: { id: 'co2' } });
  });

  it('picks a curve through the link, and tells of the one carried’s sources (#2184)', async () => {
    const fake = fakeContext();
    const made: unknown[] = [];
    let choices: CurveChoices | undefined;
    vi.mocked(curvePicker).mockImplementation((_, given, over) => {
      choices = given as unknown as CurveChoices;
      over(document.createElement('div'));
      return made as never;
    });
    const shown = mountExtraction(fake.context);
    choices?.pick('gdp');
    const [change] = fake.change.mock.calls[0] ?? [];
    expect(change?.(on)).toEqual({ ...on, halo: 'gdp' });
    choices?.lights?.pick('dug');
    const [turn] = fake.change.mock.calls[1] ?? [];
    expect(turn?.(on)).toEqual({ ...on, fuel: 'dug' });
    choices?.sources();
    expect(fake.cardShown).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: 'Fossil CO₂: sources' }),
    );
    shown.show?.({ ...on, halo: 'gdp' }, 0);
    await vi.waitFor(() => {
      expect(fake.refresh).toHaveBeenCalledTimes(6);
    });
    choices?.sources();
    expect(fake.cardShown).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: 'World GDP: sources' }),
    );
    // Another carried takes their place; the layer off, they go.
    expect(fake.sourcesKept).toHaveBeenLastCalledWith('gdp burned');
    shown.show?.(off, 0);
    expect(fake.sourcesKept).toHaveBeenLastCalledWith(null);
  });
});
