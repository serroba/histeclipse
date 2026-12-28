// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import worldJson from '../../../public/data/night-lights-world.json' with { type: 'json' };
import { NightLightsWorldSchema } from '../../data/nightLightsWorld';
import type { HistoryPainter, LayerHost } from '../../globe/layerHost';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { loadImage } from '../../util/loadImage';
import type { FeatureContext } from '../feature';
import { mountNightLights } from './body';
import { lightColours, nightLightsLayer, type LitYear } from './lights';
import { lightsBrief, yearLit } from './said';
import { nightLightsFeature } from '.';

vi.mock('../../util/loadImage', () => ({ loadImage: vi.fn() }));
beforeEach(() => {
  vi.mocked(loadImage).mockResolvedValue({ width: 3600, height: 1400 } as HTMLImageElement);
});
afterEach(() => vi.restoreAllMocks());

const world = v.parse(NightLightsWorldSchema, worldJson);
const byte = (...bytes: number[]): Uint8ClampedArray =>
  new Uint8ClampedArray(bytes.flatMap((each) => [each, each, each, 255]));

describe('the colour of a light (#2081)', () => {
  it('Given dark ground, Then it is left clear', () => {
    expect([...lightColours(byte(0))]).toEqual([0, 0, 0, 0]);
  });

  it('Given brighter and brighter light, Then it is whiter and covers more', () => {
    const made = lightColours(byte(4, 20, 80, 160, 252, 255));
    const [blue, alpha] = [2, 3].map((part) => [0, 1, 2, 3, 4].map((at) => made[at * 4 + part]));
    expect(blue).toEqual([...(blue ?? [])].sort((a = 0, b = 0) => a - b));
    expect(alpha).toEqual([...(alpha ?? [])].sort((a = 0, b = 0) => a - b));
    expect([...made.slice(16, 20)]).toEqual([255, 250, 232, 255]);
    // A byte past the brightest is as bright as it gets.
    expect([...made.slice(20)]).toEqual([255, 250, 232, 255]);
  });
});

describe('what is said of a year’s lights (#2081)', () => {
  it('Given a year, Then the lit land is said, and against the first year', () => {
    expect(lightsBrief(world, 2024)).toEqual({
      short: '3.6 million km² brightly lit',
      full: 'In 2024, 3.6 million km² of the world was brightly lit at night, 3.1 times as much as in 1992.',
    });
    expect(lightsBrief(world, 1992)?.full).toBe(
      'In 1992, 1.2 million km² of the world was brightly lit at night.',
    );
    expect(lightsBrief(world, 1993)?.full).toContain('about as much as in 1992');
  });

  it('Given a map that stops short of the north, Then its lights are said to be missing', () => {
    expect(lightsBrief(world, 2002)?.short).toBe('1.7 million km² brightly lit, no map past 59° N');
    expect(lightsBrief(world, 2002)?.full).toContain('stops at 59° north');
    const short = world.north.flatMap((_, at) =>
      lightsBrief(world, world.first + at)?.full.includes('stops at') === true
        ? [world.first + at]
        : [],
    );
    expect(short).toEqual([1997, 1998, 1999, 2000, 2001, 2002]);
  });

  it('Given a year past the maps, Then the last stays, and it says so; before them, nothing', () => {
    expect([1991, 1992, 2024, 2026].map((year) => yearLit(world, year))).toEqual([
      null,
      1992,
      2024,
      2024,
    ]);
    expect(lightsBrief(world, 2026)?.short).toBe('lights as in 2024');
    expect(lightsBrief(world, 2026)?.full).toMatch(/^The maps .* end in 2024, when 3\.6 /);
    expect(lightsBrief(world, 1991)).toBeNull();
  });
});

describe('the lights painted on the ground (#2081)', () => {
  /** Eight pixels square stand for a map of the whole Earth. */
  function painted() {
    const paints: (HistoryPainter | null)[] = [];
    const container = document.createElement('div');
    const host = {
      container,
      historyPaint: () => ({ show: (paint: HistoryPainter | null) => paints.push(paint) }),
    } as unknown as LayerHost;
    const context = {
      drawImage: vi.fn(),
      fillRect: vi.fn(),
      putImageData: vi.fn(),
      getImageData: () => ({ data: byte(0, 252) }),
    };
    const got = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(context as unknown as CanvasRenderingContext2D);
    return { layer: nightLightsLayer(host), paints, container, context, got };
  }
  const image = { width: 2, height: 1 } as HTMLImageElement;
  const lit: LitYear = { map: { image, bound: 1, colours: lightColours }, north: 75, south: -65 };

  it('Given a year, Then night covers the Earth, with the lights where the map lies', () => {
    const { layer, paints, container, context } = painted();
    layer.update(lit);
    expect(container.dataset['nightLights']).toBe('on');
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 360;
    paints[0]?.(canvas, false);
    expect(context.fillRect).toHaveBeenCalledWith(0, 0, 720, 360);
    // 75 degrees north is 15 down from the pole, two pixels each; the map is 140 deep.
    expect(context.drawImage).toHaveBeenLastCalledWith(expect.anything(), 0, 30, 720, 280);
    layer.update({ ...lit });
    expect(paints).toHaveLength(1);
    layer.update(null);
    expect(container.dataset['nightLights']).toBe('off');
    expect(paints).toEqual([expect.any(Function), null]);
  });

  it('Given a browser that gives no canvas, Then the ground is left as it is', () => {
    const { layer, paints, context, got } = painted();
    layer.update(lit);
    got.mockReturnValue(null);
    paints[0]?.(document.createElement('canvas'), false);
    expect(context.fillRect).not.toHaveBeenCalled();
    layer.update({ ...lit, map: { ...lit.map } });
    expect(paints[1]).toBeNull();
  });
});

const off = defaultViewState(new Date('2026-12-26T12:00:00Z'));
const on: ViewState = {
  ...off,
  mode: 'globe',
  ma: null,
  layers: withLayer(off.layers, 'nightLights', true),
};
const inYear = (year: number): ViewState => ({
  ...on,
  time: moveToYear(on.time, astronomicalYear(year)),
});
const JD = 2451545;

/** Earth's release as published, or out of reach. */
function mounted(earth = true, travelling = () => false) {
  const update = vi.fn();
  const refresh = vi.fn();
  const notify = vi.fn();
  const asked: string[] = [];
  const fetchJson = (url: string): Promise<Response> => {
    asked.push(url);
    if (!url.startsWith('https://'))
      return Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8')));
    if (!earth) return Promise.reject(new Error('offline'));
    const name = url.endsWith('.json') ? url.slice(url.lastIndexOf('/') + 1) : '2024.webp';
    const body = readFileSync(`e2e/fixtures/night-lights/${name}`);
    return Promise.resolve(new Response(new Uint8Array(body)));
  };
  const context = {
    base: '/',
    fetchJson,
    globe: { addLayer: () => ({ update }) },
    timeline: { travelling },
    refresh,
    notify,
  } as unknown as FeatureContext<'timeline'>;
  const feature = mountNightLights(context);
  const shown = () => update.mock.lastCall?.[0] as LitYear | null | undefined;
  /** Shows a year until `ready`, as each load asks for the moment again. */
  const until = (year: number, ready: () => boolean) =>
    vi.waitFor(() => {
      feature.show?.(inYear(year), JD);
      expect(ready()).toBe(true);
    });
  return { feature, context, asked, notify, refresh, shown, until };
}

describe('night lights on the globe (#2081)', () => {
  it('Given the layer off, Then nothing is asked for or said', () => {
    const { feature, asked } = mounted();
    feature.show?.(off, JD);
    expect(asked).toEqual([]);
    expect([feature.said?.(), feature.brief?.(), feature.load?.()]).toEqual([null, null, null]);
  });

  it('Given 2024, Then its map is painted and said; off again, it goes', async () => {
    const { feature, shown, until } = mounted();
    await until(2024, () => shown()?.map !== undefined && feature.brief?.() !== null);
    expect(shown()).toMatchObject({ north: 75, south: -65, map: { image: { width: 3600 } } });
    expect(feature.said?.()).toContain('In 2024');
    expect(feature.brief?.()?.short).toBe('3.6 million km² brightly lit');
    expect(feature.load?.()).toBeNull();
    feature.show?.(off, JD);
    expect(shown()).toBeNull();
    expect(feature.said?.()).toBeNull();
  });

  it('Given a year before the maps, Then the day comes back', async () => {
    const { feature, shown, until } = mounted();
    await until(2024, () => shown()?.map !== undefined);
    feature.show?.(inYear(1980), JD);
    expect(shown()).toBeNull();
  });

  it('Given a year whose picture is not the one listed, Then none is drawn, and it can be tried again', async () => {
    const { feature, shown, until, notify } = mounted();
    await until(2010, () => feature.load?.()?.state === 'failed');
    expect(shown()).toBeUndefined();
    expect(notify).toHaveBeenCalledWith(
      expect.stringContaining('Could not load the lights at night'),
    );
    expect(feature.brief?.()?.short).toBe('2.1 million km² brightly lit');
  });

  it('Given Earth out of reach, Then the layer offers to try again, and the figure still stands', async () => {
    const { feature, shown, until } = mounted(false);
    await until(2024, () => feature.load?.()?.state === 'failed' && feature.brief?.() !== null);
    expect(shown()).toBeUndefined();
    expect(feature.said?.()).toContain('3.6 million km²');
  });

  it('Given the years playing fast, Then the map waits its turn', async () => {
    let playing = false;
    const { feature, shown, until, refresh } = mounted(true, () => playing);
    await until(2024, () => shown()?.map !== undefined);
    playing = true;
    feature.show?.(inYear(2024), JD);
    feature.show?.(inYear(1990), JD);
    expect(shown()).not.toBeNull();
    refresh.mockClear();
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalled();
    });
  });

  it('Given its front, Then its body is wanted only over the years', () => {
    expect(nightLightsFeature.watches(on)[0]).toBe(on.layers);
    const { context } = mounted();
    const front = nightLightsFeature.mount(context, context as never);
    front.show?.(off, JD);
    expect(front.load?.()).toBeNull();
    front.show?.(on, JD);
    expect(front.load?.()).not.toBeNull();
  });
});
