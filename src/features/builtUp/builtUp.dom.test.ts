// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import worldJson from '../../../public/data/built-up-world.json' with { type: 'json' };
import { BuiltUpWorldSchema } from '../../data/builtUpWorld';
import type { LayerHost } from '../../globe/layerHost';
import { packedMapLayer, type PackedMonth } from '../../globe/packedMaps';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import { loadImage } from '../../util/loadImage';
import type { FeatureContext } from '../feature';
import { mountBuiltUp } from './body';
import { builtColours, GROUND, scaleColour } from './colours';
import { builtUpKey } from './key';
import { builtUpBrief, percent, placeWords } from './said';
import { builtUpFeature } from '.';

vi.mock('../../util/loadImage', () => ({ loadImage: vi.fn() }));
/** What is drawn on any canvas: colours laid over it, and maps. */
const drawn: string[] = [];
beforeEach(() => {
  drawn.length = 0;
  vi.mocked(loadImage).mockResolvedValue({ width: 3600, height: 1450 } as HTMLImageElement);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      ({
        fillStyle: '',
        fillRect() {
          drawn.push((this as { fillStyle: string }).fillStyle);
        },
        drawImage: () => drawn.push('map'),
        putImageData: vi.fn(),
        // Every place on the map reads as a quarter built over.
        getImageData: () => ({ data: new Uint8ClampedArray(3600 * 1450 * 4).fill(126) }),
      }) as unknown as CanvasRenderingContext2D,
  );
});
afterEach(() => vi.restoreAllMocks());

const world = v.parse(BuiltUpWorldSchema, worldJson);
const light = (colour: ArrayLike<number>): number =>
  (colour[0] ?? 0) * 0.3 + (colour[1] ?? 0) * 0.6 + (colour[2] ?? 0) * 0.1;

describe('the colours of built-up land (#2349)', () => {
  it('Given nothing built, and more and more, Then clear, and paler', () => {
    const packed = new Uint8ClampedArray([0, 4, 60, 126, 200, 252].flatMap((b) => [b, b, b, 255]));
    const made = builtColours(packed);
    const colours = [0, 1, 2, 3, 4, 5].map((at) => made.slice(at * 4, at * 4 + 4));
    expect([...(colours[0] ?? [])]).toEqual([0, 0, 0, 0]);
    const lights = colours.slice(1).map(light);
    expect(lights).toEqual([...lights].sort((a, b) => a - b));
    expect([...(colours[5] ?? [])]).toEqual([...scaleColour(1)]);
  });

  it('Given a map, Then the whole Earth is darkened first, and nothing without one', () => {
    let paint: ((canvas: HTMLCanvasElement) => void) | null = null;
    const show = (painter: typeof paint) => (paint = painter);
    const container = { dataset: {} as DOMStringMap };
    const host = { historyPaint: () => ({ show }), container } as unknown as LayerHost;
    const layer = packedMapLayer(1, 'builtUp', GROUND)(host);
    const image = { width: 3600, height: 1450 } as PackedMonth['image'];
    layer.update({ image, bound: 1, colours: builtColours, north: 85, south: -60 });
    expect(container.dataset['builtUp']).toBe('on');
    drawn.length = 0;
    (paint as ((canvas: HTMLCanvasElement) => void) | null)?.(document.createElement('canvas'));
    expect(drawn).toEqual([GROUND, 'map']);
    layer.update(null);
    expect([paint, container.dataset['builtUp']]).toEqual([null, 'off']);
  });
});

describe('what is said of a year’s built-up land (#2349)', () => {
  it('Given a year, Then the last count made by then, against the first', () => {
    expect(builtUpBrief(world, 1984)).toBeNull();
    expect(builtUpBrief(world, 1985)?.full).toMatch(
      /^By 1985, 0\.5\d million km² of the world was built or paved over\.$/,
    );
    const later = builtUpBrief(world, 2018);
    expect(later?.short).toMatch(/^\d\.\d\d million km²$/);
    expect(later?.full).toMatch(/^By 2015, .* built or paved over, \d\.\d times 1985’s\.$/);
  });

  it('Given a year past the maps, Then it says whose map stays', () => {
    expect(builtUpBrief(world, 2026)?.short).toBe('map as in 2020');
    expect(builtUpBrief(world, 2026)?.full).toMatch(/^By 2020, .* The maps end there/);
  });

  it('Given a place, Then the share of its ground, or why there is none', () => {
    expect([0.43, 0.052, 0.0004].map(percent)).toEqual(['43%', '5.2%', 'less than 0.1%']);
    expect(placeWords(0.43, 2020)).toContain('By 2020, about 43% of the ground here');
    expect(placeWords(0, 2020)).toContain('next to nothing here');
    expect(placeWords(null, 2020)).toContain('do not reach here');
  });
});

const off = defaultViewState(new Date('2026-12-27T12:00:00Z'));
const on: ViewState = {
  ...off,
  mode: 'globe',
  ma: null,
  layers: withLayer(off.layers, 'builtUp', true),
};
const inYear = (year: number): ViewState => ({
  ...on,
  time: moveToYear(on.time, astronomicalYear(year)),
});
const JD = 2451545;

/** Earth's release as published, or out of reach. */
function mounted(earth = true, travelling = () => false) {
  const update = vi.fn<(packed: PackedMonth | null) => void>();
  const setEvenLight = vi.fn();
  const asked: string[] = [];
  const added: HTMLElement[] = [];
  const fetchJson = (url: string): Promise<Response> => {
    asked.push(url);
    if (!url.startsWith('https://'))
      return Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8')));
    if (!earth) return Promise.reject(new Error('offline'));
    const file = url.slice(url.lastIndexOf('/') + 1);
    const body = readFileSync(
      `e2e/fixtures/built-up/${file.endsWith('.json') ? file : '2020.webp'}`,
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
  } as unknown as FeatureContext<'evenLight' | 'overPage' | 'timeline'>;
  const feature = mountBuiltUp(context);
  /** Shows a view until `ready`, as each load asks for the moment again. */
  const until = (state: ViewState, ready: () => boolean) =>
    vi.waitFor(() => {
      feature.show?.(state, JD);
      expect(ready()).toBe(true);
    });
  const shown = () => update.mock.lastCall?.[0];
  return { feature, context, asked, setEvenLight, shown, until, key: added[0] };
}

describe('built-up land on the globe (#2349)', () => {
  it('Given the layer off, Then nothing is asked for, said or lit', () => {
    const { feature, asked, key, setEvenLight } = mounted();
    feature.show?.(off, JD);
    expect(asked).toEqual([]);
    expect(key?.hidden).toBe(true);
    expect(setEvenLight).toHaveBeenLastCalledWith(false, 'builtUp');
    expect([feature.said?.(), feature.brief?.(), feature.here?.(off), feature.load?.()]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it('Given 2024, Then 2020’s map is painted between its latitudes, and said', async () => {
    const { feature, shown, until, key, setEvenLight } = mounted();
    await until(inYear(2024), () => Boolean(shown()) && feature.brief?.() !== null);
    expect(shown()).toMatchObject({ north: 85, south: -60, image: { width: 3600 } });
    expect(feature.said?.()).toContain('By 2020');
    expect(key?.hidden).toBe(false);
    expect(key?.textContent).toContain('by 2020');
    expect(setEvenLight).toHaveBeenLastCalledWith(true, 'builtUp');
    expect(feature.load?.()).toBeNull();
    // A place is read off the map; none picked, nothing is said of one.
    expect(feature.here?.({ ...on, location: null })).toBeNull();
    const location = { latitude: 34, longitude: 114 } as ViewState['location'];
    expect(feature.here?.({ ...on, location })).toMatchObject({
      title: 'Built-up land',
      text: expect.stringContaining('about 25% of the ground here') as string,
      why: 'builtUp',
    });
    feature.show?.(off, JD);
    expect(shown()).toBeNull();
    expect(feature.here?.({ ...off, location })).toBeNull();
  });

  it('Given a year before the maps, Then the ground is left as it is', async () => {
    const { feature, shown, until, key } = mounted();
    await until(inYear(2020), () => Boolean(shown()));
    feature.show?.(inYear(1950), JD);
    expect(shown()).toBeNull();
    expect(feature.brief?.()).toBeNull();
    expect(key?.hidden).toBe(true);
    const location = { latitude: 34, longitude: 114 } as ViewState['location'];
    expect(feature.here?.({ ...on, location })).toBeNull();
  });

  it('Given the years playing fast, Then the map waits its turn, and the total does not', async () => {
    let playing = false;
    const { feature, shown, until } = mounted(true, () => playing);
    await until(inYear(2020), () => Boolean(shown()) && feature.brief?.() !== null);
    playing = true;
    feature.show?.(inYear(2020), JD);
    feature.show?.(inYear(1950), JD);
    expect(shown()).not.toBeNull();
    expect(feature.brief?.()).toBeNull();
  });

  it('Given Earth out of reach, Then the layer offers to try again, and the total still stands', async () => {
    const { feature, until } = mounted(false);
    await until(
      inYear(2020),
      () => feature.load?.()?.state === 'failed' && feature.brief?.() !== null,
    );
    expect(feature.said?.()).toContain('million km²');
  });

  it('Given its front, Then its body is wanted only on Earth over the years', () => {
    expect(builtUpFeature.watches(on)).toContain(on.layers);
    const { context } = mounted();
    const front = builtUpFeature.mount(context, context as never);
    front.show?.(off, JD);
    expect(front.load?.()).toBeNull();
    front.show?.(on, JD);
    expect(front.load?.()).not.toBeNull();
  });
});

describe('built-up land’s key (#2349)', () => {
  it('Given a map, Then its scale and its year are said, and hidden without one', () => {
    let root: HTMLElement | undefined;
    const key = builtUpKey({
      ...mounted().context,
      overPage: { add: (each: HTMLElement) => (root = each) },
    });
    key.show(2005);
    expect(root?.querySelector('.built-up-ticks')?.textContent).toBe('025%100%');
    expect(root?.textContent).toMatch(/of the ground built or paved over by 2005$/);
    key.show(null);
    expect(root?.hidden).toBe(true);
  });
});
