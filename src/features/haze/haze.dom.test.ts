// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import worldJson from '../../../public/data/haze/index.json' with { type: 'json' };
import { HazeWorldSchema } from '../../data/haze';
import type { HazeView } from '../../data/hazeViews';
import type { PackedMonth } from '../../globe/packedMaps';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { loadImage } from '../../util/loadImage';
import type { FeatureContext } from '../feature';
import { mountHaze } from './body';
import { scaleStops, hazeColours } from './colours';
import { hazeKey } from './key';
import { hazeBrief, placeWords, yearMapped } from './said';
import { hazeFeature } from '.';

vi.mock('../../util/loadImage', () => ({ loadImage: vi.fn() }));
beforeEach(() => {
  vi.mocked(loadImage).mockImplementation(() =>
    Promise.resolve({ width: 360, height: 180 } as HTMLImageElement),
  );
  // Every place on the map: the middle of the scale, and not a clear change.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      ({
        drawImage: vi.fn(),
        getImageData: () => ({ data: new Uint8ClampedArray(360 * 180 * 4).fill(128) }),
      }) as unknown as CanvasRenderingContext2D,
  );
});
afterEach(() => vi.restoreAllMocks());

const world = v.parse(HazeWorldSchema, worldJson);

describe('the colours of the haze (#507)', () => {
  const colours = (view: HazeView, bytes: readonly (readonly number[])[]) => {
    const scale = view === 'change' ? world.scales.change : world.scales.average;
    const made = hazeColours(view, scale)(new Uint8ClampedArray(bytes.flat()));
    return bytes.map((_, at) => [...made.slice(at * 4, at * 4 + 4)]);
  };

  it('Given clean air, Then the Earth shows through, and haze covers it as it thickens', () => {
    const covers = colours(
      'average',
      [1, 20, 60, 100, 255].map((byte) => [byte, byte, byte, 255]),
    );
    const opacity = covers.map((colour) => colour[3] ?? 0);
    expect(opacity[0]).toBe(0);
    expect(opacity).toEqual([...opacity].sort((a, b) => a - b));
    expect(covers.at(-1)?.slice(0, 3)).toEqual([104, 30, 40]);
    expect(colours('years', [[0, 0, 0, 255]])).toEqual([[0, 0, 0, 0]]);
    expect(scaleStops('average')[0]).toBe('rgb(250 232 196 / 0.00)');
  });

  it('Given a change, Then clearer is blue, hazier pink, and one that is not clear dark', () => {
    const [clearer, hazier, unsure, unknown] = colours('change', [
      [1, 255, 0, 255],
      [255, 255, 0, 255],
      [255, 1, 0, 255],
      [0, 1, 0, 255],
    ]);
    expect(clearer?.slice(0, 3)).toEqual([64, 190, 240]);
    expect(hazier?.slice(0, 3)).toEqual([226, 78, 190]);
    expect(unsure).toEqual([34, 38, 46, 150]);
    expect(unknown).toEqual([0, 0, 0, 0]);
  });
});

describe('what is said of the haze (#507)', () => {
  it('Given the average or the change, Then where it is haziest, or how much has changed', () => {
    expect(hazeBrief(world, 'average', 2010)?.short).toContain('eastern China and northern India');
    expect(hazeBrief(world, 'average', 2010)?.full).toMatch(/^On average from 2003 to 2025 /);
    expect(hazeBrief(world, 'change', 2010)?.short).toBe('22% of the Earth clearer, 11% hazier');
    expect(hazeBrief(world, 'change', 2010)?.full).toMatch(/^From 2003 to 2025 .* 22% .* 11%/);
    expect(hazeBrief(world, 'average', 2002)).toBeNull();
  });

  it('Given a year, Then both figures against their limits, and whose they are after the record', () => {
    expect(hazeBrief(world, 'years', 2018)).toEqual({
      short: 'South Asia 0.35, north–south 0.08',
      full: 'In 2018 the aerosol optical depth over South Asia was 0.35, past the limit of 0.25 proposed for it. The north’s was 0.08 above the south’s, within the planetary boundary of 0.1.',
    });
    expect(hazeBrief(world, 'years', 2026)?.short).toMatch(/, as in 2025$/);
    expect(hazeBrief(world, 'years', 2026)?.full).toMatch(/ends in 2025\.$/);
    expect([2002, 2003, 2026].map((year) => yearMapped(world, year))).toEqual([null, 2003, 2025]);
  });

  it('Given a place, Then its haze as light lost, or its change, and what it counts', () => {
    const delhi = { latitude: 28.6, longitude: 77.2 };
    const [hazy, cleared] = [
      { value: 0.7, clear: true },
      { value: -0.05, clear: true },
    ];
    expect(placeWords(hazy, world, 'average', delhi)).toBe(
      'On average from 2003 to 2025 the aerosol optical depth here was 0.70: haze that takes 50% out of a straight beam of green light from overhead. It counts dust and sea salt as well as smoke and pollution.',
    );
    expect(placeWords(hazy, world, 2012, delhi)).toMatch(/^In 2012 the aerosol optical depth/);
    expect(placeWords(cleared, world, 'change', delhi)).toContain('grew clearer: its aerosol');
    expect(placeWords(cleared, world, 'change', delhi)).toContain(
      'fell by about 0.05 in ten years',
    );
    expect(placeWords(hazy, world, 'change', delhi)).toContain('grew hazier');
    expect(placeWords({ ...hazy, clear: false }, world, 'change', delhi)).toContain(
      'no clear change',
    );
    expect(placeWords(null, world, 'average', delhi)).toBe('The map has nothing here.');
  });

  it('Given Mexico City or Hawaii, Then it warns that the map reads too high there', () => {
    const hazy = { value: 1.2, clear: true };
    for (const place of [
      { latitude: 19.4, longitude: -99.1 },
      { latitude: 19.7, longitude: -155.1 },
    ])
      expect(placeWords(hazy, world, 'average', place)).toContain('reads too high here');
    expect(placeWords(hazy, world, 'average', { latitude: 19.4, longitude: -90 })).not.toContain(
      'too high',
    );
  });
});

const off = defaultViewState(new Date('2026-12-27T12:00:00Z'));
const on: ViewState = {
  ...off,
  mode: 'globe',
  ma: null,
  layers: withLayer(off.layers, 'haze', true),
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
    const body = readFileSync(`e2e/fixtures/haze/${file.endsWith('.json') ? file : '2025.webp'}`);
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
  const feature = mountHaze(context);
  /** Shows a view until `ready`, as each load asks for the moment again. */
  const until = (state: ViewState, ready: () => boolean) =>
    vi.waitFor(() => {
      feature.show?.(state, JD);
      expect(ready()).toBe(true);
    });
  const shown = () => update.mock.lastCall?.[0] ?? null;
  return { feature, context, asked, setEvenLight, change, shown, until, key: added[0] };
}

describe('Haze and dust on the globe (#507)', () => {
  const as = (haze: HazeView, year: number) => inYear(year, { haze });

  it('Given the layer off, Then nothing is asked for, said or lit', () => {
    const { feature, asked, key, setEvenLight, shown } = mounted();
    feature.show?.(off, JD);
    expect([asked, key?.hidden, shown()]).toEqual([[], true, null]);
    expect(setEvenLight).toHaveBeenLastCalledWith(false, 'haze');
    expect([feature.said?.(), feature.brief?.(), feature.here?.(off), feature.load?.()]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it('Given the average, then the change, Then the site’s own maps are painted, and Earth is not asked', async () => {
    const { feature, shown, until, key, asked } = mounted();
    await until(as('average', 2010), () => shown() !== null);
    const average = shown();
    expect(vi.mocked(loadImage)).toHaveBeenCalledExactlyOnceWith('/data/haze/average.webp');
    expect(feature.said?.()).toContain('haziest over eastern China');
    expect(key?.textContent).toContain('0 is clear air');
    expect(feature.here?.({ ...on, location: null })).toBeNull();
    expect(feature.here?.({ ...on, location })).toMatchObject({
      title: 'Haze and dust',
      text: expect.stringMatching(/^On average /) as string,
      why: 'haze',
    });
    await until(as('change', 2010), () => shown() !== null && shown() !== average);
    expect(vi.mocked(loadImage)).toHaveBeenLastCalledWith('/data/haze/change.webp');
    expect(asked).toEqual(['/data/haze/index.json']);
    expect(feature.here?.({ ...on, location })).toMatchObject({
      text: expect.stringContaining('no clear change') as string,
    });
    expect(feature.load?.()).toBeNull();
    // Before the record there is nothing to show of it.
    feature.show?.(as('change', 1990), JD);
    expect([shown(), feature.brief?.()]).toEqual([null, null]);
  });

  it('Given 2025 year by year, Then Earth’s map is painted, and stays as the last after it', async () => {
    const { feature, shown, until, key } = mounted();
    await until(as('years', 2025), () => shown() !== null);
    expect(feature.brief?.()?.short).toContain('South Asia');
    expect(feature.here?.({ ...on, location })).toMatchObject({
      text: expect.stringMatching(/^In 2025 /) as string,
    });
    expect(key?.textContent).not.toContain('map of');
    feature.show?.(as('years', 2026), JD);
    expect(shown()).not.toBeNull();
    expect(key?.textContent).toContain('(map of 2025)');
    feature.show?.(off, JD);
    expect(shown()).toBeNull();
  });

  it('Given the years playing fast, Then the last map waits', async () => {
    let playing = false;
    const { feature, shown, until } = mounted({ up: true }, () => playing);
    await until(as('years', 2025), () => shown() !== null);
    playing = true;
    feature.show?.(as('years', 2025), JD);
    feature.show?.(as('years', 1990), JD);
    expect(shown()).not.toBeNull();
    playing = false;
    feature.show?.(as('years', 1990), JD);
    expect(shown()).toBeNull();
  });

  it('Given Earth out of reach, Then the average stands in and says so, and Try again brings the year’s', async () => {
    const earth = { up: false };
    const { feature, shown, until, key } = mounted(earth);
    await until(as('years', 2025), () => shown() !== null);
    const spare = shown();
    expect(key?.textContent).toContain('the average, as the year’s map did not load');
    expect(feature.here?.({ ...on, location })).toMatchObject({
      text: expect.stringMatching(/^On average from 2003 to 2025 /) as string,
    });
    earth.up = true;
    const load = feature.load?.();
    expect(load?.state).toBe('failed');
    if (load?.state === 'failed') load.retry();
    await until(as('years', 2025), () => shown() !== null && feature.load?.() === null);
    expect(shown()).not.toBe(spare);
    expect(key?.textContent).not.toContain('did not load');
  });

  it('Given its front, Then its body is wanted only on Earth over the years', () => {
    expect(hazeFeature.watches(on)).toContain('average');
    const { context } = mounted();
    const front = hazeFeature.mount(context, context as never);
    front.show?.(off, JD);
    expect(front.load?.()).toBeNull();
    front.show?.(on, JD);
    expect(front.load?.()).not.toBeNull();
  });
});

describe('Haze and dust’s key (#507)', () => {
  it('Given a way, Then its button is pressed and its own scale is said; a tap picks another', () => {
    const { context, change } = mounted();
    let root: HTMLElement | undefined;
    const key = hazeKey({
      ...context,
      overPage: { add: (each: HTMLElement) => (root = each) },
    });
    key.show({ picked: 'average', drawn: 'average', note: null });
    const buttons = [...(root?.querySelectorAll('button') ?? [])];
    expect(buttons.map((each) => [each.textContent, each.getAttribute('aria-pressed')])).toEqual([
      ['Average', 'true'],
      ['Since 2003', 'false'],
      ['Year by year', 'false'],
    ]);
    expect(root?.querySelector('.haze-ticks')?.textContent).toBe('00.40.8+');
    buttons[2]?.click();
    expect(change.mock.lastCall?.[0](on).haze).toBe('years');
    key.show({ picked: 'change', drawn: 'change', note: null });
    expect(root?.querySelector('.haze-ticks')?.textContent).toBe('−0.10+0.1');
    key.show(null);
    expect(root?.hidden).toBe(true);
  });
});
