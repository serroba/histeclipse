// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import worldJson from '../../../public/data/fertiliser-world.json' with { type: 'json' };
import { FertiliserWorldSchema } from '../../data/fertiliserWorld';
import type { PackedMonth } from '../../globe/packedMaps';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { loadImage } from '../../util/loadImage';
import type { FeatureContext } from '../feature';
import { fertiliserShown } from '../years/fertiliserStrip';
import { mountFertiliser } from './body';
import { fertiliserColours, scaleColour, topByte } from './colours';
import { fertiliserKey } from './key';
import { fertiliserBrief, placeWords, yearMapped } from './said';
import { fertiliserFeature } from '.';

vi.mock('../../util/loadImage', () => ({ loadImage: vi.fn() }));
/** Every place on the map reads as this byte. */
let byte = 128;
beforeEach(() => {
  byte = 128;
  vi.mocked(loadImage).mockResolvedValue({ width: 720, height: 280 } as HTMLImageElement);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      ({
        drawImage: vi.fn(),
        getImageData: () => ({ data: new Uint8ClampedArray(720 * 280 * 4).fill(byte) }),
      }) as unknown as CanvasRenderingContext2D,
  );
});
afterEach(() => vi.restoreAllMocks());

const world = v.parse(FertiliserWorldSchema, worldJson);
const pixels = (...bytes: number[]): Uint8ClampedArray =>
  new Uint8ClampedArray(bytes.flatMap((each) => [each, each, each, 255]));
const light = (colour: ArrayLike<number>): number =>
  (colour[0] ?? 0) * 0.3 + (colour[1] ?? 0) * 0.6 + (colour[2] ?? 0) * 0.1;

describe('the colours of fertiliser (#2081)', () => {
  it('Given the sea, land with none and more and more, Then clear, dim, and paler', () => {
    const top = topByte('nitrogen', 750);
    const made = fertiliserColours(pixels(0, 1, 40, 100, 160, 200, 255), top);
    const colour = (at: number) => made.slice(at * 4, at * 4 + 4);
    expect([...colour(0)]).toEqual([0, 0, 0, 0]);
    expect(colour(1)[3]).toBe(205);
    const lights = [1, 2, 3, 4, 5].map((at) => light(colour(at)));
    expect(lights).toEqual([...lights].sort((a, b) => a - b));
    // The top and all above it share the last colour.
    expect([...colour(5)]).toEqual([...scaleColour(1)]);
    expect([...colour(6)]).toEqual([...scaleColour(1)]);
  });
});

describe('what is said of a year’s fertiliser (#2081)', () => {
  it('Given a year with a map, Then the world’s total, against the first year’s', () => {
    expect(fertiliserBrief(world, 'nitrogen', 2013)).toEqual({
      short: '106.9 million t of nitrogen',
      full: 'In 2013 the world’s farms used 106.9 million tonnes of nitrogen, 9.3 times 1961’s.',
    });
    expect(fertiliserBrief(world, 'phosphorus', 1961)?.full).toBe(
      'In 1961 the world’s farms used 4.8 million tonnes of phosphorus.',
    );
    expect(fertiliserBrief(world, 'nitrogen', 1960)).toBeNull();
  });

  it('Given a year past the maps, Then it says whose map stays, and the total goes on', () => {
    expect(fertiliserBrief(world, 'nitrogen', 2024)?.short).toBe('nitrogen, map as in 2013');
    expect(fertiliserBrief(world, 'nitrogen', 2026)?.full).toMatch(
      /^In 2024 .* 115\.2 million tonnes of nitrogen, .* end in 2013/,
    );
    const held = { first: 1961, last: 2013 };
    expect([1960, 1961, 2026].map((year) => yearMapped(held, year))).toEqual([null, 1961, 2013]);
  });

  it('Given a place, Then the rate on its fields, or why there is none', () => {
    expect(placeWords(285.2, 'nitrogen', 2013)).toContain('about 285 kg of nitrogen on each');
    expect(placeWords(9.84, 'phosphorus', 1990)).toContain('In 1990, about 9.8 kg');
    expect(placeWords(0, 'nitrogen', 2013)).toContain('no nitrogen here');
    expect(placeWords(null, 'nitrogen', 2013)).toContain('nothing here');
  });
});

const off = defaultViewState(new Date('2026-12-26T12:00:00Z'));
const on: ViewState = {
  ...off,
  mode: 'globe',
  ma: null,
  layers: withLayer(off.layers, 'fertiliser', true),
};
const inYear = (year: number, more: Partial<ViewState> = {}): ViewState => ({
  ...on,
  time: moveToYear(on.time, astronomicalYear(year)),
  ...more,
});
const JD = 2451545;

/** Earth's release as published, or out of reach. */
function mounted(earth = true, travelling = () => false) {
  const update = vi.fn<(packed: PackedMonth | null) => void>();
  const setEvenLight = vi.fn();
  const change = vi.fn<(to: (state: ViewState) => ViewState) => void>();
  const asked: string[] = [];
  const added: HTMLElement[] = [];
  const nutrients = JSON.parse(readFileSync('e2e/fixtures/fertiliser/fertiliser.json', 'utf8')) as {
    nutrients: Record<string, { years: [number, number, string][] }>;
  };
  const pictures = new Map(
    Object.entries(nutrients.nutrients).map(([name, { years }]) => [years.at(-1)?.[2], name]),
  );
  const fetchJson = (url: string): Promise<Response> => {
    asked.push(url);
    if (!url.startsWith('https://'))
      return Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8')));
    if (!earth) return Promise.reject(new Error('offline'));
    const file = url.slice(url.lastIndexOf('/') + 1);
    const nutrient = pictures.get(file.replace('.webp', '')) ?? 'nitrogen';
    const name = file.endsWith('.json') ? file : `${nutrient}-2013.webp`;
    const body = readFileSync(`e2e/fixtures/fertiliser/${name}`);
    return Promise.resolve(new Response(new Uint8Array(body)));
  };
  const context = {
    base: '/',
    fetchJson,
    globe: { addLayer: () => ({ update }) },
    evenLight: { setEvenLight },
    overPage: { add: (root: HTMLElement) => added.push(root) },
    timeline: { travelling },
    refresh: vi.fn(),
    notify: vi.fn(),
    change,
  } as unknown as FeatureContext<'evenLight' | 'overPage' | 'timeline'>;
  const feature = mountFertiliser(context);
  /** Shows a view until `ready`, as each load asks for the moment again. */
  const until = (state: ViewState, ready: () => boolean) =>
    vi.waitFor(() => {
      feature.show?.(state, JD);
      expect(ready()).toBe(true);
    });
  const shown = () => update.mock.lastCall?.[0];
  return { feature, context, asked, setEvenLight, change, shown, until, key: added[0] };
}

describe('fertiliser on the globe (#2081)', () => {
  it('Given the layer off, Then nothing is asked for, said or lit', () => {
    const { feature, asked, key, setEvenLight } = mounted();
    feature.show?.(off, JD);
    expect(asked).toEqual([]);
    expect(key?.hidden).toBe(true);
    expect(setEvenLight).toHaveBeenLastCalledWith(false, 'fertiliser');
    expect([feature.said?.(), feature.brief?.(), feature.here?.(off), feature.load?.()]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it('Given 2013, Then its map is painted between its latitudes, and said', async () => {
    const { feature, shown, until, key, setEvenLight } = mounted();
    await until(inYear(2013), () => Boolean(shown()) && feature.brief?.() !== null);
    expect(shown()).toMatchObject({ north: 84, south: -56, image: { width: 720 } });
    expect(shown()?.bound).toBeCloseTo(topByte('nitrogen', 750));
    expect(feature.said?.()).toContain('106.9 million tonnes of nitrogen');
    expect(key?.hidden).toBe(false);
    expect(setEvenLight).toHaveBeenLastCalledWith(true, 'fertiliser');
    expect(feature.load?.()).toBeNull();
    // A place is read off the map; none picked, nothing is said of one.
    expect(feature.here?.({ ...on, location: null })).toBeNull();
    const location = { latitude: 34, longitude: 114 } as ViewState['location'];
    expect(feature.here?.({ ...on, location })).toMatchObject({
      title: 'Fertiliser',
      text: expect.stringContaining('about 188 kg of nitrogen') as string,
      why: 'fertiliser',
    });
    feature.show?.(off, JD);
    expect(shown()).toBeNull();
    expect(feature.here?.({ ...off, location })).toBeNull();
  });

  it('keeps the last map for each nutrient while its total and year strip advance (#2474)', async () => {
    const { feature, shown, until, change, key, asked } = mounted();
    const record = { want: vi.fn(), value: () => world };
    const check = (state: ViewState, total: number) => {
      const { nutrient } = state;
      const year = state.time.date.year;
      const short =
        year === 2013 ? `${String(total)} million t of ${nutrient}` : `${nutrient}, map as in 2013`;
      expect(feature.brief?.()?.short).toBe(short);
      expect(feature.said?.()).toContain(
        `In ${String(year)} the world’s farms used ${String(total)} million tonnes of ${nutrient}`,
      );
      const strip = fertiliserShown(state, record, { first: 1961, last: 2024 });
      expect(strip?.text).toContain(
        `${nutrient} fertiliser, ${String(year)}: ${String(total)} million tonnes`,
      );
      expect(strip?.points).toContainEqual([year, total]);
    };
    const later = (state: ViewState, total: number) => {
      const map = shown();
      const requests = asked.length;
      const next = inYear(2024, { nutrient: state.nutrient });
      feature.show?.(next, JD);
      expect(shown()).toBe(map);
      expect(asked).toHaveLength(requests);
      expect(key?.textContent).toContain('as in 2013');
      const location = { latitude: 34, longitude: 114 } as ViewState['location'];
      expect(feature.here?.({ ...next, location })).toMatchObject({
        text: expect.stringMatching(/^In 2013,/) as string,
      });
      check(next, total);
    };

    const nitrogen = inYear(2013);
    await until(nitrogen, () => Boolean(shown()) && feature.brief?.() !== null);
    check(nitrogen, 106.9);
    later(nitrogen, 115.2);

    feature.show?.(nitrogen, JD);
    const buttons = [...(key?.querySelectorAll('button') ?? [])];
    buttons.find((button) => button.textContent === 'Phosphorus')?.click();
    const other = change.mock.lastCall?.[0](nitrogen) ?? nitrogen;
    expect(other.nutrient).toBe('phosphorus');
    feature.show?.(other, JD);
    expect(shown()).toBeNull();
    await until(other, () => Boolean(shown()));
    expect(shown()?.bound).toBeCloseTo(topByte('phosphorus', 180));
    check(other, 19.3);
    later(other, 19.2);
  });

  it('Given a year before the maps, Then the ground is left as it is', async () => {
    const { feature, shown, until } = mounted();
    await until(inYear(2013), () => Boolean(shown()));
    feature.show?.(inYear(1950), JD);
    expect(shown()).toBeNull();
    expect(feature.brief?.()).toBeNull();
    const location = { latitude: 34, longitude: 114 } as ViewState['location'];
    expect(feature.here?.({ ...on, location })).toBeNull();
  });

  it('Given the years playing fast, Then the map waits its turn, and the total does not', async () => {
    let playing = false;
    const { feature, shown, until } = mounted(true, () => playing);
    await until(inYear(2013), () => Boolean(shown()) && feature.brief?.() !== null);
    playing = true;
    feature.show?.(inYear(2013), JD);
    feature.show?.(inYear(1950), JD);
    expect(shown()).not.toBeNull();
    expect(feature.brief?.()).toBeNull();
  });

  it('Given Earth out of reach, Then both nutrients still show their local totals and offer a retry (#2474)', async () => {
    const { feature, until, shown } = mounted(false);
    await until(
      inYear(2013),
      () => feature.load?.()?.state === 'failed' && feature.brief?.() !== null,
    );
    expect(feature.said?.()).toContain('106.9 million tonnes');
    feature.show?.(inYear(2024, { nutrient: 'phosphorus' }), JD);
    expect(shown()).toBeUndefined();
    expect(feature.load?.()?.state).toBe('failed');
    expect(feature.said?.()).toContain('19.2 million tonnes of phosphorus');
  });

  it('Given its front, Then its body is wanted only on Earth over the years', () => {
    expect(fertiliserFeature.watches(on)).toContain('nitrogen');
    const { context } = mounted();
    const front = fertiliserFeature.mount(context, context as never);
    front.show?.(off, JD);
    expect(front.load?.()).toBeNull();
    front.show?.(on, JD);
    expect(front.load?.()).not.toBeNull();
  });
});

describe('fertiliser’s key (#2081)', () => {
  it('Given a nutrient, Then its button is pressed and its own scale is said; a tap picks the other', () => {
    const { context, change } = mounted();
    let root: HTMLElement | undefined;
    const key = fertiliserKey({
      ...context,
      overPage: { add: (each: HTMLElement) => (root = each) },
    });
    key.show('phosphorus', 2013);
    const buttons = [...(root?.querySelectorAll('button') ?? [])];
    expect(buttons.map((each) => [each.textContent, each.getAttribute('aria-pressed')])).toEqual([
      ['Nitrogen', 'false'],
      ['Phosphorus', 'true'],
    ]);
    expect(root?.querySelector('.fertiliser-ticks')?.textContent).toBe('01560+');
    expect(root?.textContent).toMatch(/hectare of fields$/);
    // Past the maps, the last one stays: the key says whose it is.
    key.show('nitrogen', 2024);
    expect(root?.textContent).toMatch(/hectare of fields, as in 2013$/);
    expect(root?.querySelector('.fertiliser-ticks')?.textContent).toBe('0100400+');
    buttons[0]?.click();
    expect(change.mock.lastCall?.[0](inYear(2013, { nutrient: 'phosphorus' })).nutrient).toBe(
      'nitrogen',
    );
    key.show(null, 2024);
    expect(root?.hidden).toBe(true);
  });
});
