// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import worldJson from '../../../public/data/ocean-acidity/index.json' with { type: 'json' };
import type { AcidityMap } from '../../data/acidityMaps';
import { AcidityWorldSchema } from '../../data/oceanAcidity';
import type { PackedMonth } from '../../globe/packedMaps';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { loadImage } from '../../util/loadImage';
import type { FeatureContext } from '../feature';
import { mountOceanAcidity } from './body';
import { acidityColours, scaleColour } from './colours';
import { acidityKey } from './key';
import { acidityBrief, changeWords, placeWords, yearMapped } from './said';
import { oceanAcidityFeature } from '.';

vi.mock('../../util/loadImage', () => ({ loadImage: vi.fn() }));
beforeEach(() => {
  vi.mocked(loadImage).mockImplementation(() =>
    Promise.resolve({ width: 360, height: 180 } as HTMLImageElement),
  );
  // Every place on the map: aragonite 2.5, pH 8.05 and no change.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      ({
        drawImage: vi.fn(),
        getImageData: () => ({ data: new Uint8ClampedArray(360 * 180 * 4).fill(128) }),
      }) as unknown as CanvasRenderingContext2D,
  );
});
afterEach(() => vi.restoreAllMocks());

const world = v.parse(AcidityWorldSchema, worldJson);
const light = (colour: ArrayLike<number>): number =>
  (colour[0] ?? 0) * 0.3 + (colour[1] ?? 0) * 0.6 + (colour[2] ?? 0) * 0.1;

describe('the colours of the sea’s acidity (#504)', () => {
  it('Given each map, Then more acid is paler, and land is left clear', () => {
    const colours = (map: AcidityMap, bytes: readonly (readonly number[])[]) => {
      const made = acidityColours(map, world.scales)(new Uint8ClampedArray(bytes.flat()));
      return bytes.map((_, at) => [...made.slice(at * 4, at * 4 + 4)]);
    };
    // More change, a lower pH and less aragonite: each from less acid to more.
    const change = colours(
      'change',
      [128, 180, 210].map((b) => [9, 9, b, 255]),
    );
    const ph = colours(
      'ph',
      [180, 120, 70].map((g) => [9, g, 9, 255]),
    );
    const aragonite = colours(
      'aragonite',
      [200, 130, 60].map((r) => [r, 9, 9, 255]),
    );
    for (const made of [change, ph, aragonite]) {
      const lights = made.map(light);
      expect(lights).toEqual([...lights].sort((a, b) => a - b));
      expect(new Set(lights).size).toBe(3);
    }
    expect(colours('ph', [[0, 0, 0, 255]])).toEqual([[0, 0, 0, 0]]);
    // Beyond its end, a scale keeps its last colour.
    expect(colours('change', [[9, 9, 255, 255]])).toEqual([[...scaleColour(1)]]);
  });
});

describe('what is said of the sea’s acidity (#504)', () => {
  it('Given a year with a map, Then the picked figure is short, and all three are said', () => {
    expect(acidityBrief(world, 'change', 2024)).toEqual({
      short: '+17% since the 1980s',
      full: 'In 2024 the sea’s surface was about 17% more acid than in 1983–1987: pH 8.04, aragonite saturation 2.98.',
    });
    expect(acidityBrief(world, 'ph', 1990)?.short).toBe('pH 8.10');
    expect(acidityBrief(world, 'aragonite', 1983)?.short).toBe('aragonite 3.30');
    expect(acidityBrief(world, 'change', 1982)).toBeNull();
  });

  it('Given a year past the record, Then it says whose map stays', () => {
    expect(acidityBrief(world, 'ph', 2026)?.short).toBe('pH 8.04, as in 2024');
    expect(acidityBrief(world, 'ph', 2026)?.full).toMatch(/^In 2024 .* ends in 2024\.$/);
    expect([1982, 1983, 2026].map((year) => yearMapped(world, year))).toEqual([null, 1983, 2024]);
    expect([-3.2, 0.2].map(changeWords)).toEqual([
      'about 3% less acid than in 1983–1987',
      'about as acid as in 1983–1987',
    ]);
  });

  it('Given a place, Then its three values, a warning where shells dissolve, or why there is none', () => {
    const place = { change: 16.3, ph: 7.937, aragonite: 2.7 };
    expect(placeWords(place, 2024)).toMatch(
      /^In 2024 .* about 16% more acid .* pH was about 7\.94 .* about 2\.7\. It is an estimate/,
    );
    expect(placeWords({ ...place, aragonite: 0.4 }, 2024)).toContain('about 0.4, low enough');
    expect(placeWords(null, 2003)).toContain('The map of 2003 has nothing here');
  });
});

const off = defaultViewState(new Date('2026-12-27T12:00:00Z'));
const on: ViewState = {
  ...off,
  mode: 'globe',
  ma: null,
  layers: withLayer(off.layers, 'oceanAcidity', true),
};
const inYear = (year: number, more: Partial<ViewState> = {}): ViewState => ({
  ...on,
  time: moveToYear(on.time, astronomicalYear(year)),
  ...more,
});
const JD = 2451545;
const location = { latitude: 0, longitude: -110 } as ViewState['location'];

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
      `e2e/fixtures/ocean-acidity/${file.endsWith('.json') ? file : '2024.webp'}`,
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
  const feature = mountOceanAcidity(context);
  /** Shows a view until `ready`, as each load asks for the moment again. */
  const until = (state: ViewState, ready: () => boolean) =>
    vi.waitFor(() => {
      feature.show?.(state, JD);
      expect(ready()).toBe(true);
    });
  const shown = () => update.mock.lastCall?.[0] ?? null;
  return { feature, context, asked, setEvenLight, change, shown, until, key: added[0] };
}

describe('Ocean acidity on the globe (#504)', () => {
  it('Given the layer off, Then nothing is asked for, said or lit', () => {
    const { feature, asked, key, setEvenLight, shown } = mounted();
    feature.show?.(off, JD);
    expect([asked, key?.hidden, shown()]).toEqual([[], true, null]);
    expect(setEvenLight).toHaveBeenLastCalledWith(false, 'oceanAcidity');
    expect([feature.said?.(), feature.brief?.(), feature.here?.(off), feature.load?.()]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it('Given 2024, Then its map is painted and said, and a place is read off it', async () => {
    const { feature, shown, until, key, setEvenLight } = mounted();
    await until(inYear(2024), () => shown() !== null && feature.brief?.() !== null);
    expect(shown()?.image).toMatchObject({ width: 360 });
    expect(feature.said?.()).toContain('17% more acid');
    expect(key?.hidden).toBe(false);
    expect(key?.textContent).not.toContain('map of');
    expect(setEvenLight).toHaveBeenLastCalledWith(true, 'oceanAcidity');
    expect(feature.load?.()).toBeNull();
    expect(feature.here?.({ ...on, location: null })).toBeNull();
    expect(feature.here?.({ ...on, location })).toMatchObject({
      title: 'Ocean acidity',
      text: expect.stringContaining('pH was about 8.05') as string,
      why: 'oceanAcidity',
    });
    // Past the record the last map stays, and the key says whose it is.
    feature.show?.(inYear(2026), JD);
    expect(shown()).not.toBeNull();
    expect(key?.textContent).toContain('(map of 2024)');
    feature.show?.(off, JD);
    expect(shown()).toBeNull();
  });

  it('Given pH picked, Then the change’s map goes at once, and pH’s comes from the same picture', async () => {
    const { feature, shown, until, asked } = mounted();
    await until(inYear(2024), () => shown() !== null && feature.brief?.() !== null);
    const [before, requests] = [shown(), asked.length];
    const other = inYear(2024, { acidity: 'ph' });
    feature.show?.(other, JD);
    expect(shown()).toBeNull();
    await until(other, () => shown() !== null);
    expect(shown()).not.toBe(before);
    expect(asked).toHaveLength(requests);
    expect(feature.brief?.()?.short).toBe('pH 8.04');
  });

  it('Given a year before the maps, or the years playing fast, Then no map, or the last one waits', async () => {
    let playing = false;
    const { feature, shown, until } = mounted({ up: true }, () => playing);
    await until(inYear(2024), () => shown() !== null);
    playing = true;
    feature.show?.(inYear(2024), JD);
    feature.show?.(inYear(1970), JD);
    expect(shown()).not.toBeNull();
    playing = false;
    feature.show?.(inYear(1970), JD);
    expect([shown(), feature.brief?.(), feature.here?.({ ...on, location })]).toEqual([
      null,
      null,
      null,
    ]);
  });

  it('Given Earth out of reach, Then the site’s own map stands in, and Try again brings Earth’s', async () => {
    const earth = { up: false };
    const { feature, shown, until, key } = mounted(earth);
    await until(inYear(2003), () => shown() !== null);
    expect(vi.mocked(loadImage)).toHaveBeenCalledWith('/data/ocean-acidity/2024.webp');
    // It is the last year's, and says so, on the globe's key and of a place.
    expect(key?.textContent).toContain('(map of 2024)');
    expect(feature.here?.({ ...on, location })).toMatchObject({
      text: expect.stringMatching(/^In 2024 /) as string,
    });
    const spare = shown();
    // Another of its three maps is in the same file; a year before the record has none.
    feature.show?.(inYear(2003, { acidity: 'aragonite' }), JD);
    expect(shown()).not.toBe(spare);
    feature.show?.(inYear(1970), JD);
    expect(shown()).toBeNull();
    earth.up = true;
    feature.show?.(inYear(2024), JD);
    const load = feature.load?.();
    expect(load?.state).toBe('failed');
    if (load?.state === 'failed') load.retry();
    await until(inYear(2024), () => shown() !== null && feature.load?.() === null);
    expect(shown()).not.toBe(spare);
    expect(key?.textContent).not.toContain('map of');
  });

  it('Given neither Earth’s maps nor the site’s, Then the sea is left as it is', async () => {
    vi.mocked(loadImage).mockRejectedValue(new Error('offline'));
    const { feature, shown, until } = mounted({ up: false });
    await until(
      inYear(2003),
      () => feature.load?.()?.state === 'failed' && feature.brief?.() !== null,
    );
    expect(shown()).toBeNull();
    expect(feature.here?.({ ...on, location })).toBeNull();
  });

  it('Given its front, Then its body is wanted only on Earth over the years', () => {
    expect(oceanAcidityFeature.watches(on)).toContain('change');
    const { context } = mounted();
    const front = oceanAcidityFeature.mount(context, context as never);
    front.show?.(off, JD);
    expect(front.load?.()).toBeNull();
    front.show?.(on, JD);
    expect(front.load?.()).not.toBeNull();
  });
});

describe('Ocean acidity’s key (#504)', () => {
  it('Given a map, Then its button is pressed and its own scale is said; a tap picks another', () => {
    const { context, change } = mounted();
    let root: HTMLElement | undefined;
    const key = acidityKey({
      ...context,
      overPage: { add: (each: HTMLElement) => (root = each) },
    });
    key.show('ph', null);
    const buttons = [...(root?.querySelectorAll('button') ?? [])];
    expect(buttons.map((each) => [each.textContent, each.getAttribute('aria-pressed')])).toEqual([
      ['Change', 'false'],
      ['pH', 'true'],
      ['Aragonite', 'false'],
    ]);
    expect(root?.querySelector('.acidity-ticks')?.textContent).toBe('8.28.18.07.9');
    expect(root?.textContent).toMatch(/lower is more acid$/);
    buttons[2]?.click();
    expect(change.mock.lastCall?.[0](on).acidity).toBe('aragonite');
    key.show(null, null);
    expect(root?.hidden).toBe(true);
  });
});
