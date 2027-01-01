// @vitest-environment happy-dom
import { Matrix4, PerspectiveCamera } from 'three';
import * as v from 'valibot';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import file from '../../../public/data/star-names.json' with { type: 'json' };
import type { StarPoints } from '../../data/nearbyStars';
import { namedStars, StarNamesSchema, type NamedStar } from '../../data/starNames';
import type { LayerHost } from '../../globe/layerHost';
import { isCatalogueNumber } from './nameRule';
import { offered, starNames, starsToName } from './starNames';
import { LY } from './topicLight';

// Light-years from the Sun: Sirius, Alpha Centauri A and B, Vega, and a star 900 light-years off.
const stars = {
  count: 5,
  positions: new Float32Array([
    -1.6, 8.1, -2.5, -1.6, -1.4, -3.8, -1.6, -1.4, -3.8, 3, -19, 16, 0, 900, 0,
  ]),
} as StarPoints;
const star = (
  index: number,
  hip: number,
  name: string,
  shown: string | null = name,
): NamedStar => ({
  index,
  hip,
  name,
  bayer: null,
  shown,
});
const named = [
  star(0, 32_349, 'Sirius'),
  star(1, 71_683, 'Rigil Kentaurus', 'Alpha Centauri'),
  star(2, 71_681, 'Toliman', null),
  star(3, 91_262, 'Vega'),
  star(4, 1, 'Far'),
  star(9, 2, 'Not among the stars'),
];
const scale = new Matrix4().makeScale(LY, LY, LY);

// The rule chooses names a few times a second at most (`nameBoard.ts`): here every frame is late
// enough for a choice.
let clock = 0;
beforeEach(() => {
  vi.spyOn(performance, 'now').mockImplementation(() => (clock += 1000));
});
afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

it('names a star by what it goes by, once, and leaves a named system to its marker', () => {
  const all = starsToName(stars, named, new Set([91_262]));
  expect(all.map(({ name }) => name)).toEqual(['Sirius', 'Alpha Centauri', 'Far']);
  expect(all[0]?.distance).toBeCloseTo(8.6, 1);
});

it('takes every name the file gives for a name, not a catalogue number', () => {
  const all = namedStars(v.parse(StarNamesSchema, file), file.of);
  expect(all.length).toBeGreaterThan(500);
  const numbers = all.filter(({ shown }) => shown !== null && isCatalogueNumber(shown));
  expect(numbers.map(({ shown }) => shown)).toEqual([]);
});

it('offers the brightest of the stars within reach, and none from outside their range', () => {
  const all = starsToName(stars, named, new Set());
  const near = offered(all, scale, 20);
  expect(near.map(({ name, kind, weight }) => [name, kind, weight])).toEqual([
    ['Sirius', 'star', -0],
    ['Alpha Centauri', 'star', -1],
    ['Vega', 'star', -2],
  ]);
  expect((near[0]?.at.length() ?? 0) / LY).toBeCloseTo(8.6, 1);
  // From 1,000 light-years Sirius is one point with the Sun: the far star alone is named.
  expect(offered(all, scale, 1000).map(({ name }) => name)).toEqual(['Far']);
  expect(offered(all, scale, 30_000)).toEqual([]);
});

function setup(want: Promise<readonly NamedStar[]>) {
  const container = document.createElement('div');
  document.body.append(container);
  Object.defineProperties(container, {
    clientWidth: { value: 1000 },
    clientHeight: { value: 800 },
  });
  const camera = new PerspectiveCamera(60, 1.25, 0.0001, 2e15);
  camera.position.set(0, 0, 20 * LY);
  camera.updateMatrixWorld();
  const hooks: (() => void)[] = [];
  const requestRender = vi.fn();
  const host = {
    camera,
    container,
    requestRender,
    pickable: vi.fn(),
    afterRender: (fn: () => void) => hooks.push(fn),
  } as unknown as LayerHost;
  const add = vi.fn();
  const update = starNames(host, stars, want, { add }, () => Promise.resolve(new Set<number>()));
  const frame = () => {
    for (const hook of [...hooks, ...hooks]) hook();
  };
  const shown = () =>
    [...container.querySelectorAll('.star-space-name')].map(({ textContent }) => textContent);
  return { requestRender, add, update, frame, shown };
}

it('draws the names once their file is in, while the stars are in the scene', async () => {
  const { requestRender, add, update, frame, shown } = setup(Promise.resolve(named));
  update(scale);
  frame();
  expect(shown()).toEqual([]);
  await Promise.resolve();
  await Promise.resolve();
  expect(requestRender).toHaveBeenCalled();
  frame();
  expect(shown()).toContain('Sirius');
  expect(document.querySelector('[data-host="host-32349"]')?.textContent).toBe('Sirius');
  // Each can be flown to, named just now or not.
  const known = add.mock.calls.flatMap(([all]) => all as { name: string }[]);
  expect(known.map(({ name }) => name)).toEqual(expect.arrayContaining(['Sirius', 'Far']));
  expect(shown()).not.toContain('Far');
  update(null);
  frame();
  expect(shown()).toEqual([]);
});

it('names no star when the names do not load', async () => {
  const { update, frame, shown } = setup(Promise.reject(new Error('offline')));
  update(scale);
  await Promise.resolve();
  await Promise.resolve();
  frame();
  expect(shown()).toEqual([]);
});
