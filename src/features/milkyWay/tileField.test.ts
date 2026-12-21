import { Matrix4, Vector3 } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import type * as tiles from '../../data/skyTiles';
import { loadTile, loadTileIndex, type Chunk, type TileIndex } from '../../data/skyTiles';
import type { Projection } from '../../globe/galaxyProjection';
import type { GalaxyPoints } from './galaxyPoints';
import { bounds, onScreen, pointBudget, tileField, TILES_FROM_MLY } from './tileField';

vi.mock('../../data/skyTiles', async (original) => ({
  ...(await original<typeof tiles>()),
  loadTileIndex: vi.fn(),
  loadTile: vi.fn(),
}));
afterEach(() => {
  vi.resetAllMocks();
});

const chunk = (cell: number, n: number): Chunk => [cell, n, 0, 0, 0, 'a'.repeat(64)];
function index(level: number, chunks: Chunk[]): TileIndex {
  const total = chunks.reduce((sum, c) => sum + Number(c[1]), 0);
  return {
    level,
    kinds: ['BGS_BRIGHT', 'LRG', 'ELG_LOPnotqso', 'QSO'],
    totals: [total, 0, 0, 0],
    chunks,
  };
}
const settle = () => new Promise((resolve) => setTimeout(resolve));

function setup(width = 1000, levelOne = [chunk(0, 100), chunk(4, 100)]) {
  vi.mocked(loadTileIndex).mockImplementation((_, level) =>
    Promise.resolve(index(level, level === 0 ? [chunk(0, 10)] : level === 1 ? levelOne : [])),
  );
  vi.mocked(loadTile).mockImplementation((_, __, [, count]) => {
    const n = Number(count);
    return Promise.resolve({
      positions: new Float32Array(3 * n),
      distances: new Float32Array(n),
      kinds: new Uint8Array(n),
    });
  });
  const held = new Map<string, number>();
  const drop = vi.fn((key: string) => {
    held.delete(key);
  });
  const points: GalaxyPoints = {
    put: vi.fn((key: string, cloud: { distances: Float32Array }) => {
      held.set(key, cloud.distances.length);
    }),
    drop,
    get count() {
      return [...held.values()].reduce((sum, n) => sum + n, 0);
    },
    draw: vi.fn(),
    dispose: vi.fn(),
  };
  const invalidate = vi.fn();
  const field = tileField(vi.fn(), points, invalidate);
  // Cells with RA under 180° (cell ids 0–3 at level 1) are in front of the camera, the rest
  // behind it; each cell looks hundreds of pixels across.
  const view: Projection = {
    width,
    height: 600,
    matrix: new Matrix4(),
    eye: new Vector3(0, 0, 1e9),
    stretch: 1,
    closer: 1,
    horizonMly: 46_186,
    project: (p) => (p.y > 0 ? { x: width / 2, y: 300, scale: 1 } : null),
  };
  return { field, points, held, drop, invalidate, view };
}

it('waits for DESI’s nearest galaxies, then holds level 0 and refines only cells in view', async () => {
  const { field, held, invalidate, view } = setup();
  expect(field.update(view, TILES_FROM_MLY - 1, 0)).toBe(false);
  expect(loadTileIndex).not.toHaveBeenCalled();
  field.update(view, 20000, 0);
  await settle();
  expect(field.totals).toEqual([10, 0, 0, 0]);
  expect(invalidate).toHaveBeenCalled();
  field.update(view, 20000, 0);
  await settle();
  expect([...held.keys()]).toEqual(['0/0']);
  expect(vi.mocked(loadTileIndex).mock.calls.map(([, level]) => level)).toEqual([0, 1]);
  field.update(view, 20000, 10);
  await settle();
  expect([...held.keys()]).toEqual(['0/0', '1/0']);
  expect(vi.mocked(loadTileIndex).mock.calls.map(([, level]) => level)).toEqual([0, 1, 2]);
});

it('keeps DESI at level zero during the journey, then restores detail even after zooming back in', async () => {
  const { field, view } = setup();
  for (const t of [0, 100, 200]) {
    field.update(view, 20000, t, true);
    await settle();
  }
  expect(loadTileIndex).toHaveBeenCalledTimes(1);
  expect(field.opacity('0/0', 800)).toBe(1);
  for (const t of [1000, 1100, 1200, 1800]) {
    field.update(view, 20000, t);
    await settle();
  }
  expect(field.opacity('1/0', 1800)).toBe(1);
  field.update(view, 20000, 1900, true);
  expect(field.opacity('1/0', 2500)).toBe(0);
  expect(field.opacity('0/0', 2500)).toBe(1);
});

it('fades a tile in as it arrives and out once no longer wanted, asking for frames meanwhile', async () => {
  const { field, view } = setup();
  field.update(view, 20000, 0);
  await settle();
  field.update(view, 20000, 0);
  await settle();
  field.update(view, 20000, 1000);
  await settle();
  expect(field.update(view, 20000, 1000)).toBe(true);
  expect(field.opacity('1/0', 1000)).toBe(0);
  expect(field.opacity('1/0', 1250)).toBeCloseTo(0.5);
  expect(field.update(view, 20000, 1500)).toBe(false);
  expect(field.opacity('1/0', 1500)).toBe(1);
  // Too far to draw: the finer tile fades out; level 0 stays.
  view.eye.set(0, 0, 1e9);
  view.project = () => ({ x: 500, y: 300, scale: 1e-9 });
  expect(field.update(view, 20000, 1600)).toBe(true);
  expect(field.opacity('1/0', 1750)).toBeCloseTo(0.5);
  expect(field.opacity('1/0', 2200)).toBe(0);
  expect(field.opacity('0/0', 2200)).toBe(1);
  expect(field.opacity('9/9', 2200)).toBe(0);
});

it('fetches a level whole or not at all, freeing the least recently wanted to make room', async () => {
  const run = async (view: Projection, from: number) => {
    for (let now = from; now < from + 5; now++) {
      field.update(view, 20000, now);
      await settle();
    }
  };
  const many = Array.from({ length: 8 }, (_, i) => chunk(i, 50_000));
  const { field, held, points, drop, view } = setup(400, many);
  expect(pointBudget(400)).toBe(300_000);
  // All eight cells in view: 400,000 points do not fit, so the level waits whole.
  const everywhere = { ...view, project: () => ({ x: 200, y: 300, scale: 1 }) };
  await run(everywhere, 0);
  expect([...held.keys()]).toEqual(['0/0']);
  // Four in view fit.
  await run(view, 10);
  expect(held.size).toBe(5);
  expect(drop).not.toHaveBeenCalled();
  // Turn to the other four: just enough old ones make room, so the new view is as dense; the
  // last old one stays held but faded out.
  view.project = (p) => (p.y < 0 ? { x: 200, y: 300, scale: 1 } : null);
  await run(view, 20);
  expect(drop).toHaveBeenCalledTimes(3);
  const kept = [...held.keys()].filter((key) => !['0/0', '1/4', '1/5', '1/6', '1/7'].includes(key));
  expect(kept).toHaveLength(1);
  field.update(view, 20000, 1000);
  field.update(view, 20000, 1500);
  expect(field.opacity(kept[0] ?? '', 1500)).toBe(0);
  expect(['1/4', '1/5', '1/6', '1/7'].map((key) => field.opacity(key, 1500))).toEqual([1, 1, 1, 1]);
  expect(points.count).toBeLessThanOrEqual(300_000);
});

it('counts only its own points against its share, however many another field holds', async () => {
  const { field, held, view } = setup(1000, [chunk(0, 100), chunk(1, 100)]);
  // Another survey's field has filled the shared layer far past this one's budget.
  held.set('south/0/0', 5_000_000);
  for (const now of [0, 10, 20]) {
    field.update(view, 20000, now);
    await settle();
  }
  expect([...held.keys()].sort()).toEqual(['0/0', '1/0', '1/1', 'south/0/0']);
});

it('offers a retry when level 0 fails, and drops late answers after disposal', async () => {
  const { field, held, view } = setup();
  vi.mocked(loadTileIndex).mockRejectedValueOnce(new Error('offline'));
  field.update(view, 20000, 0);
  await settle();
  expect(field.failed).toBe(true);
  field.retry();
  expect(field.failed).toBe(false);
  field.update(view, 20000, 0);
  await settle();
  vi.mocked(loadTile).mockRejectedValueOnce(new Error('offline'));
  field.update(view, 20000, 0);
  await settle();
  expect(field.failed).toBe(true);
  field.retry();
  field.update(view, 20000, 0);
  field.dispose();
  await settle();
  expect(held.size).toBe(0);
});

it('bounds a cell and sizes it on screen, whole when the eye is inside it', () => {
  const { centre, radius } = bounds(0, 0);
  expect(centre.length()).toBeLessThan(radius);
  const view = {
    width: 800,
    height: 600,
    matrix: new Matrix4(),
    eye: new Vector3(),
    stretch: 1,
    closer: 1,
    horizonMly: 46_186,
    project: () => ({ x: 400, y: 300, scale: 0.5 }),
  };
  expect(onScreen(view, centre, radius)).toBe(Infinity);
  view.eye.set(0, 0, 1e9);
  expect(onScreen(view, centre, radius)).toBeCloseTo(radius / 2);
  view.project = () => ({ x: -1e9, y: 300, scale: 0.5 });
  expect(onScreen(view, centre, radius)).toBe(0);
});
