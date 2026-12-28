// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import worldJson from '../../../public/data/land-water/index.json' with { type: 'json' };
import { LandWaterWorldSchema } from '../../data/landWater';
import type { LandWaterView } from '../../data/landWaterViews';
import type { PackedMonth } from '../../globe/packedMaps';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { loadImage } from '../../util/loadImage';
import type { FeatureContext } from '../feature';
import { mountLandWater } from './body';
import { scaleColours, waterColours } from './colours';
import { landWaterKey } from './key';
import { landWaterBrief, missed, placeWords, yearMapped } from './said';
import { landWaterFeature } from '.';

vi.mock('../../util/loadImage', () => ({ loadImage: vi.fn() }));
beforeEach(() => {
  vi.mocked(loadImage).mockImplementation(() =>
    Promise.resolve({ width: 360, height: 180 } as HTMLImageElement),
  );
  // Every place on the map: the middle of the scale, and not a clear trend.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      ({
        drawImage: vi.fn(),
        getImageData: () => ({ data: new Uint8ClampedArray(360 * 180 * 4).fill(128) }),
      }) as unknown as CanvasRenderingContext2D,
  );
});
afterEach(() => vi.restoreAllMocks());

const world = v.parse(LandWaterWorldSchema, worldJson);

describe('the colours of the land’s water (#506)', () => {
  const colours = (view: LandWaterView, bytes: readonly (readonly number[])[]) => {
    const scale = view === 'trend' ? world.scale : ([-200, 100] as const);
    const made = waterColours(view, [...scale])(new Uint8ClampedArray(bytes.flat()));
    return bytes.map((_, at) => [...made.slice(at * 4, at * 4 + 4)]);
  };

  it('Given less water, Then it is brown, and more is blue-green; the sea is left clear', () => {
    const [less, more, sea] = colours('years', [
      [100, 100, 100, 255],
      [255, 255, 255, 255],
      [0, 0, 0, 255],
    ]);
    expect(less?.slice(0, 3)).toEqual([140, 81, 10]);
    expect(more?.slice(0, 3)).toEqual([1, 118, 108]);
    expect(sea).toEqual([0, 0, 0, 0]);
    expect(scaleColours([-1, 1])).toEqual(['rgb(140 81 10)', 'rgb(1 118 108)']);
  });

  it('Given a trend that is not clear, Then it is darker than the same one where it is', () => {
    const [clear, not] = colours('trend', [
      [150, 255, 0, 255],
      [150, 1, 0, 255],
    ]);
    const light = (colour?: number[]) => (colour ?? []).slice(0, 3).reduce((a, b) => a + b, 0);
    expect(light(not)).toBeLessThan(light(clear));
  });
});

describe('what is said of the land’s water (#506)', () => {
  it('Given the change since 2003, Then how much of the land dries and wets', () => {
    expect(landWaterBrief(world, 'trend', 2010)?.short).toBe('31% of land drying, 19% wetting');
    expect(landWaterBrief(world, 'trend', 2010)?.full).toMatch(/^From 2003 to 2025 .* 31% .* 19%/);
    expect(landWaterBrief(world, 'trend', 2002)).toBeNull();
  });

  it('Given a year, Then the land’s total against average, whose it is, or why there is none', () => {
    expect(landWaterBrief(world, 'years', 2025)).toEqual({
      short: 'about 3,700 km³ less than average',
      full: 'In 2025 the land held about 3,700 cubic kilometres less water than on average in 2002–2020.',
    });
    expect(landWaterBrief(world, 'years', 2004)?.short).toBe('about 1,600 km³ more than average');
    expect(landWaterBrief(world, 'years', 2026)?.short).toMatch(/average, as in 2025$/);
    expect(landWaterBrief(world, 'years', 2026)?.full).toMatch(/ends in 2025\.$/);
    expect(landWaterBrief(world, 'years', 2018)).toEqual({
      short: 'too few months measured',
      full: 'No satellite weighed the land’s water from July 2017 to May 2018, so there is no map for 2018.',
    });
    expect([2002, 2003, 2017, 2026].map((year) => yearMapped(world, year))).toEqual([
      null,
      2003,
      null,
      2025,
    ]);
    expect([2002, 2003, 2018].map((year) => missed(world, year))).toEqual([false, false, true]);
  });

  it('Given a place, Then its change or its year, and that the map is of regions', () => {
    const [lost, gained] = [
      { centimetres: -5.4, clear: true },
      { centimetres: 3, clear: true },
    ];
    expect(placeWords(lost, world, null)).toMatch(/lost about 5\.4 cm of water a year.* 300 km/);
    expect(placeWords(gained, world, null)).toContain('gained about 3.0 cm');
    expect(placeWords({ ...lost, clear: false }, world, null)).toContain('no clear loss or gain');
    expect(placeWords(lost, world, 2012)).toMatch(/^In 2012 .* held about 5 cm less water than/);
    expect(placeWords(gained, world, 2012)).toContain('about 3 cm more water than');
    expect(placeWords({ centimetres: 0.4, clear: true }, world, 2012)).toContain(
      'about as much water as on average',
    );
    expect(placeWords(null, world, null)).toContain('leaves out the sea, Greenland and Antarctica');
  });
});

const off = defaultViewState(new Date('2026-12-27T12:00:00Z'));
const on: ViewState = {
  ...off,
  mode: 'globe',
  ma: null,
  layers: withLayer(off.layers, 'landWater', true),
};
const inYear = (year: number, more: Partial<ViewState> = {}): ViewState => ({
  ...on,
  time: moveToYear(on.time, astronomicalYear(year)),
  ...more,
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
      `e2e/fixtures/land-water/${file.endsWith('.json') ? file : '2025.webp'}`,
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
  const feature = mountLandWater(context);
  /** Shows a view until `ready`, as each load asks for the moment again. */
  const until = (state: ViewState, ready: () => boolean) =>
    vi.waitFor(() => {
      feature.show?.(state, JD);
      expect(ready()).toBe(true);
    });
  const shown = () => update.mock.lastCall?.[0] ?? null;
  return { feature, context, asked, setEvenLight, change, shown, until, key: added[0] };
}

describe('Land water on the globe (#506)', () => {
  const years = (year: number) => inYear(year, { landWater: 'years' });

  it('Given the layer off, Then nothing is asked for, said or lit', () => {
    const { feature, asked, key, setEvenLight, shown } = mounted();
    feature.show?.(off, JD);
    expect([asked, key?.hidden, shown()]).toEqual([[], true, null]);
    expect(setEvenLight).toHaveBeenLastCalledWith(false, 'landWater');
    expect([feature.said?.(), feature.brief?.(), feature.here?.(off), feature.load?.()]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it('Given the change since 2003, Then the site’s own map is painted, and Earth is not asked', async () => {
    const { feature, shown, until, key, asked } = mounted();
    await until(inYear(2017), () => shown() !== null);
    expect(asked).toEqual(['/data/land-water/index.json']);
    expect(vi.mocked(loadImage)).toHaveBeenCalledExactlyOnceWith('/data/land-water/trend.webp');
    expect(feature.said?.()).toContain('31% of the land mapped');
    expect(key?.textContent).toContain('a year');
    expect(feature.load?.()).toBeNull();
    expect(feature.here?.({ ...on, location: null })).toBeNull();
    expect(feature.here?.({ ...on, location })).toMatchObject({
      title: 'Land water',
      text: expect.stringContaining('no clear loss or gain') as string,
      why: 'landWater',
    });
    // Before the record there is nothing to show of it.
    feature.show?.(inYear(1990), JD);
    expect([shown(), feature.brief?.()]).toEqual([null, null]);
  });

  it('Given 2025 year by year, Then Earth’s map is painted, and stays as the last after it', async () => {
    const { feature, shown, until, key } = mounted();
    await until(inYear(2025), () => shown() !== null);
    const change = shown();
    await until(years(2025), () => shown() !== null && shown() !== change);
    expect(feature.brief?.()?.short).toContain('3,700 km³ less');
    expect(feature.here?.({ ...on, location })).toMatchObject({
      text: expect.stringMatching(/^In 2025 /) as string,
    });
    expect(key?.textContent).not.toContain('map of');
    feature.show?.(years(2026), JD);
    expect(shown()).not.toBeNull();
    expect(key?.textContent).toContain('(map of 2025)');
    feature.show?.(off, JD);
    expect(shown()).toBeNull();
  });

  it('Given a year without enough months, Then no map is painted, and the key says why', async () => {
    const { feature, shown, until, key } = mounted();
    await until(years(2025), () => shown() !== null);
    feature.show?.(years(2017), JD);
    expect(shown()).toBeNull();
    expect(key?.textContent).toContain('(too few months measured in 2017)');
    expect(feature.here?.({ ...on, location })).toBeNull();
  });

  it('Given the years playing fast, Then the last map waits', async () => {
    let playing = false;
    const { feature, shown, until } = mounted({ up: true }, () => playing);
    await until(years(2025), () => shown() !== null);
    playing = true;
    feature.show?.(years(2025), JD);
    feature.show?.(years(1990), JD);
    expect(shown()).not.toBeNull();
    playing = false;
    feature.show?.(years(1990), JD);
    expect(shown()).toBeNull();
  });

  it('Given Earth out of reach, Then the change stands in and says so, and Try again brings the year’s', async () => {
    const earth = { up: false };
    const { feature, shown, until, key } = mounted(earth);
    await until(years(2025), () => shown() !== null);
    const spare = shown();
    expect(key?.textContent).toContain('the change since 2003, as the year’s map did not load');
    expect(feature.here?.({ ...on, location })).toMatchObject({
      text: expect.stringMatching(/^From 2003 to 2025 /) as string,
    });
    // It stands in for a map that did not load, not for a year that has none.
    feature.show?.(years(2018), JD);
    expect(shown()).toBeNull();
    earth.up = true;
    feature.show?.(years(2025), JD);
    const load = feature.load?.();
    expect(load?.state).toBe('failed');
    if (load?.state === 'failed') load.retry();
    await until(years(2025), () => shown() !== null && feature.load?.() === null);
    expect(shown()).not.toBe(spare);
    expect(key?.textContent).not.toContain('did not load');
  });

  it('Given its front, Then its body is wanted only on Earth over the years', () => {
    expect(landWaterFeature.watches(on)).toContain('trend');
    const { context } = mounted();
    const front = landWaterFeature.mount(context, context as never);
    front.show?.(off, JD);
    expect(front.load?.()).toBeNull();
    front.show?.(on, JD);
    expect(front.load?.()).not.toBeNull();
  });
});

describe('Land water’s key (#506)', () => {
  it('Given a way, Then its button is pressed and its own scale is said; a tap picks the other', () => {
    const { context, change } = mounted();
    let root: HTMLElement | undefined;
    const key = landWaterKey({
      ...context,
      overPage: { add: (each: HTMLElement) => (root = each) },
    });
    key.show({ picked: 'trend', drawn: 'trend', note: null });
    const buttons = [...(root?.querySelectorAll('button') ?? [])];
    expect(buttons.map((each) => [each.textContent, each.getAttribute('aria-pressed')])).toEqual([
      ['Since 2003', 'true'],
      ['Year by year', 'false'],
    ]);
    expect(root?.querySelector('.land-water-ticks')?.textContent).toBe('−20+2');
    buttons[1]?.click();
    expect(change.mock.lastCall?.[0](on).landWater).toBe('years');
    key.show({ picked: 'years', drawn: 'years', note: null });
    expect(root?.querySelector('.land-water-ticks')?.textContent).toBe('−200+20');
    key.show(null);
    expect(root?.hidden).toBe(true);
  });
});
