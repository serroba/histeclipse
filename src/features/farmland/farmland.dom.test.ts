// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ownJson from '../../../public/data/farmland/index.json' with { type: 'json' };
import { FarmlandSchema } from '../../data/farmland';
import { area, stepAt, totalsAt } from '../../data/farmlandTotals';
import type { FarmlandView } from '../../data/farmlandViews';
import type { PackedMonth } from '../../globe/packedMaps';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { loadImage } from '../../util/loadImage';
import type { FeatureContext } from '../feature';
import { mountFarmland } from './body';
import { farmlandColours, useStops } from './colours';
import { farmlandKey } from './key';
import { farmlandBrief, placeWords } from './said';
import { farmlandFeature } from '.';

vi.mock('../../util/loadImage', () => ({ loadImage: vi.fn() }));
beforeEach(() => {
  vi.mocked(loadImage).mockImplementation(() =>
    Promise.resolve({ width: 1440, height: 720 } as HTMLImageElement),
  );
  // Every place on the map: a quarter of the land cropped, and a quarter grazed.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      ({
        drawImage: vi.fn(),
        getImageData: () => ({ data: new Uint8ClampedArray(1440 * 720 * 4).fill(129) }),
      }) as unknown as CanvasRenderingContext2D,
  );
});
afterEach(() => vi.restoreAllMocks());

const world = v.parse(FarmlandSchema, ownJson);

describe('the colours of farmland (#503)', () => {
  const colours = (view: FarmlandView, bytes: readonly (readonly [number, number])[]) => {
    const made = farmlandColours(view)(
      new Uint8ClampedArray(bytes.flatMap(([red, green]) => [red, green, 0, 255])),
    );
    return bytes.map((_, at) => [...made.slice(at * 4, at * 4 + 4)]);
  };

  it('Given the sea, or land not used, Then the Earth shows through', () => {
    for (const view of ['both', 'cropland', 'grazing'] as const)
      expect(
        colours(view, [
          [0, 0],
          [1, 1],
        ]),
      ).toEqual([
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ]);
  });

  it('Given land all of one use, Then its brightest colour; each view leaves out the other', () => {
    const [gold, teal] = [
      [255, 224, 120, 250],
      [160, 240, 226, 250],
    ];
    expect(
      colours('both', [
        [253, 1],
        [1, 253],
      ]),
    ).toEqual([gold, teal]);
    expect(colours('cropland', [[253, 253]])).toEqual([gold]);
    expect(colours('grazing', [[253, 253]])).toEqual([teal]);
    expect(colours('cropland', [[1, 253]])).toEqual([[0, 0, 0, 0]]);
  });

  it('Given both uses, Then a mix between the two, stronger where more is used', () => {
    const [little, much] = colours('both', [
      [45, 45],
      [169, 169],
    ]);
    expect(much?.[0]).toBeGreaterThan(160);
    expect(much?.[0]).toBeLessThan(255);
    expect(much?.[3]).toBeGreaterThan(little?.[3] ?? 255);
    expect(useStops.cropland).toHaveLength(4);
    expect(useStops.grazing[3]).toBe('rgb(160 240 226 / 0.98)');
  });
});

/** A map of one square: its cropland and its grazing land. */
const map = (red: number, green: number) => ({
  width: 1,
  height: 1,
  data: new Uint8ClampedArray([red, green, 0, 255]),
});

describe('what is said of farmland (#503)', () => {
  it('Given a year, Then the last step not after it stands for it, and none before the first', () => {
    expect([-10001, -9999, 1704, 2026].map((year) => stepAt([-9999, 1700, 1710], year))).toEqual([
      null,
      0,
      1,
      2,
    ]);
    expect(totalsAt(world, -10001)).toBeNull();
    expect(totalsAt(world, 1704)?.year).toBe(1700);
    expect(totalsAt(world, 2026)?.year).toBe(2023);
  });

  it('Given each view, Then its share of the land and both areas, and how far to trust them', () => {
    const [both, crops, grass] = (['both', 'cropland', 'grazing'] as const).map((view) =>
      farmlandBrief(world, view, 2026),
    );
    expect(both?.short).toMatch(/^3\d% of the land cropped or grazed$/);
    expect(crops?.short).toMatch(/^1\d% of the land cropped$/);
    expect(grass?.short).toMatch(/^2\d% of the land grazed$/);
    expect(both?.full).toMatch(/^In 2023 CE: cropland, 16\.\d million km²; grazing land, 3/);
    expect(both?.full).toContain('report to the FAO');
    expect(farmlandBrief(world, 'both', 1850)?.full).toContain('It is an estimate');
    expect(farmlandBrief(world, 'both', 1000)?.full).toContain('It is a rough estimate');
    expect(farmlandBrief(world, 'both', -10001)).toBeNull();
    const none = {
      ...world,
      cropland: world.years.map(() => 0),
      grazing: world.years.map(() => 0),
    };
    expect(farmlandBrief(none, 'grazing', -9999)?.short).toBe('almost no land grazed yet');
  });

  it('Given an area, Then in words that suit its size', () => {
    expect([0, 0.004, 0.0412, 3.29].map(area)).toEqual([
      'none',
      'under 10,000 km²',
      '40,000 km²',
      '3.3 million km²',
    ]);
  });

  it('Given a place, Then the share of its land under each use', () => {
    const at = { latitude: 30, longitude: 31 };
    const text = placeWords(map(129, 253), -4999, at);
    expect(text).toMatch(/^In 5000 BCE, cropland: 26% of the land here; grazing land: 100%\./);
    expect(text).toContain('is an estimate');
    expect(placeWords(map(5, 1), 1700, at)).toContain('cropland: under 0.1% of the land here');
    expect(placeWords(map(1, 1), 1700, at)).toContain('no cropland or grazing land is mapped here');
    expect(placeWords(map(0, 0), 1700, at)).toBe('The map has no land here.');
  });
});

const off = defaultViewState(new Date('2026-12-27T12:00:00Z'));
const on: ViewState = {
  ...off,
  mode: 'globe',
  ma: null,
  layers: withLayer(off.layers, 'farmland', true),
};
const at = (year: number, farmland: FarmlandView = 'both'): ViewState => ({
  ...on,
  time: moveToYear(on.time, astronomicalYear(year)),
  farmland,
});
const JD = 2451545;
const location = { latitude: 0, longitude: 20 } as ViewState['location'];

/** Earth's release as published, or out of reach until it is back. */
function mounted(earth = { up: true }, travelling = () => false) {
  const update = vi.fn<(packed: PackedMonth | null) => void>();
  const setEvenLight = vi.fn();
  const change = vi.fn<(to: (state: ViewState) => ViewState) => void>();
  const asked: string[] = [];
  const added: HTMLElement[] = [];
  const fetchJson = (url: string): Promise<Response> => {
    asked.push(url);
    if (!url.startsWith('https://'))
      return Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8')));
    if (!earth.up) return Promise.reject(new Error('offline'));
    const file = url.slice(url.lastIndexOf('/') + 1);
    const body = readFileSync(
      `e2e/fixtures/farmland/${file.endsWith('.json') ? file : '1700.webp'}`,
    );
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
  const feature = mountFarmland(context);
  /** Shows a view until `ready`, as each load asks for the moment again. */
  const until = (state: ViewState, ready: () => boolean) =>
    vi.waitFor(() => {
      feature.show?.(state, JD);
      expect(ready()).toBe(true);
    });
  const shown = () => update.mock.lastCall?.[0] ?? null;
  const hereText = () => [feature.here?.({ ...on, location }) ?? []].flat()[0]?.text;
  return { feature, context, asked, setEvenLight, change, shown, until, hereText, key: added[0] };
}

describe('Farmland on the globe (#503)', () => {
  it('Given the layer off, Then nothing is asked for, said or lit', () => {
    const { feature, asked, key, setEvenLight, shown } = mounted();
    feature.show?.(off, JD);
    expect([asked, key?.hidden, shown()]).toEqual([[], true, null]);
    expect(setEvenLight).toHaveBeenLastCalledWith(false, 'farmland');
    expect([feature.said?.(), feature.brief?.(), feature.here?.(off), feature.load?.()]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it('Given today, Then the site’s own last map is painted in each view, and Earth is not asked', async () => {
    const { feature, shown, until, key, asked, hereText } = mounted();
    await until(at(2026), () => shown() !== null);
    const both = shown();
    expect(vi.mocked(loadImage)).toHaveBeenCalledExactlyOnceWith('/data/farmland/2023.webp');
    expect(key?.textContent).toContain('of the land (map of 2023 CE)');
    expect(feature.said?.()).toContain('In 2023 CE');
    expect(feature.here?.({ ...on, location: null })).toBeNull();
    expect(hereText()).toMatch(/^In 2023 CE, cropland: 26%/);
    feature.show?.(at(2026, 'cropland'), JD);
    expect(shown()?.image).toBe(both?.image);
    expect(shown()?.colours).not.toBe(both?.colours);
    // Back again it is the very same, so nothing is coloured twice.
    feature.show?.(at(2026), JD);
    expect(shown()).toBe(both);
    expect(asked).toEqual(['/data/farmland/index.json']);
    expect(feature.load?.()).toBeNull();
    feature.show?.(at(-10500), JD);
    expect([shown(), feature.brief?.(), feature.here?.({ ...on, location })]).toEqual([
      null,
      null,
      null,
    ]);
  });

  it('Given 1705, Then Earth’s map of 1700 is painted, and the next few are fetched ahead', async () => {
    const { feature, shown, until, key, asked, hereText } = mounted();
    await until(at(1705), () => shown() !== null);
    expect(key?.textContent).toContain('(map of 1700 CE)');
    expect(hereText()).toMatch(/^In 1700 CE/);
    // Those three are not the picture kept for the tests, so each is refused and asked for again.
    expect(new Set(asked.filter((url) => url.endsWith('.webp'))).size).toBe(4);
    feature.show?.(at(1700), JD);
    expect(key?.textContent).not.toContain('map of');
    // The site's own is not fetched until the years come near it.
    expect(vi.mocked(loadImage)).not.toHaveBeenCalledWith('/data/farmland/2023.webp');
    feature.show?.(at(2000), JD);
    expect(vi.mocked(loadImage)).toHaveBeenCalledWith('/data/farmland/2023.webp');
    feature.show?.(off, JD);
    expect(shown()).toBeNull();
  });

  it('Given today and then 1700, Then the last map stays until Earth’s is there', async () => {
    const { feature, shown, until, hereText } = mounted();
    await until(at(2026), () => shown() !== null);
    const today = shown();
    feature.show?.(at(1700), JD);
    expect(shown()).toBe(today);
    // Nothing is said of a place from a map of another year.
    expect(hereText()).toBeUndefined();
    await until(at(1700), () => shown() !== today);
    expect(hereText()).toMatch(/^In 1700 CE/);
  });

  it('Given the years playing fast, Then the map before stays until it is time for the next', async () => {
    let playing = false;
    const { feature, shown, until } = mounted({ up: true }, () => playing);
    await until(at(1700), () => shown() !== null);
    const before = shown();
    playing = true;
    feature.show?.(at(1700), JD);
    feature.show?.(at(1500), JD);
    expect(shown()).toBe(before);
  });

  it('Given Earth out of reach, Then the last map stands in and says so, and Try again brings the year’s', async () => {
    const earth = { up: false };
    const { feature, shown, until, key, hereText } = mounted(earth);
    await until(at(1700), () => shown() !== null);
    const spare = shown();
    expect(key?.textContent).toContain('map of 2023 CE, as this year’s did not load');
    expect(hereText()).toMatch(/^In 2023 CE/);
    earth.up = true;
    const load = feature.load?.();
    expect(load?.state).toBe('failed');
    if (load?.state === 'failed') load.retry();
    await until(at(1700), () => shown() !== spare && feature.load?.() === null);
    expect(hereText()).toMatch(/^In 1700 CE/);
    expect(key?.textContent).not.toContain('did not load');
  });

  it('Given its front, Then its body is wanted only on Earth over the years', () => {
    expect(farmlandFeature.watches(on)).toContain('both');
    const { context } = mounted();
    const front = farmlandFeature.mount(context, context as never);
    front.show?.(off, JD);
    expect(front.load?.()).toBeNull();
    front.show?.(on, JD);
    expect(front.load?.()).not.toBeNull();
  });
});

describe('Farmland’s key (#503)', () => {
  it('Given a view, Then its button is pressed and its colours are named; a tap picks another', () => {
    const { context, change } = mounted();
    let root: HTMLElement | undefined;
    const key = farmlandKey({
      ...context,
      overPage: { add: (each: HTMLElement) => (root = each) },
    });
    const hidden = (name: string) =>
      [...(root?.querySelectorAll<HTMLElement>(`.farmland-${name}`) ?? [])].map(
        (each) => each.hidden,
      );
    key.show({ view: 'both', note: null });
    const buttons = [...(root?.querySelectorAll('button') ?? [])];
    expect(buttons.map((each) => [each.textContent, each.getAttribute('aria-pressed')])).toEqual([
      ['Both', 'true'],
      ['Crops', 'false'],
      ['Grazing', 'false'],
    ]);
    expect([hidden('ramp'), hidden('use')]).toEqual([
      [false, false],
      [false, false],
    ]);
    buttons[1]?.click();
    expect(change.mock.lastCall?.[0](on).farmland).toBe('cropland');
    key.show({ view: 'grazing', note: 'map of 1700 CE' });
    expect([hidden('ramp'), hidden('use')]).toEqual([
      [true, false],
      [true, true],
    ]);
    expect(root?.textContent).toContain('of the land (map of 1700 CE)');
    key.show(null);
    expect(root?.hidden).toBe(true);
  });
});
