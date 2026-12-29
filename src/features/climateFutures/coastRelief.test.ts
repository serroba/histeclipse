import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ReliefTiles } from '../../data/reliefTiles';
import type { ReliefPatch } from '../../globe/reliefPaint';
import { paintReliefCoasts } from './coastRelief';
import { EXPOSED_COLOUR, REFERENCE_COLOUR, SHORE_COLOUR } from './coastTrace';

const grid: ReliefTiles = {
  schemaVersion: 1,
  credit: 'ETOPO 2022',
  source: 'https://doi.org/10.25921/fd45-gt74',
  tileSize: 6,
  border: 2,
  path: '{z}/{x}/{y}.webp',
  offset: 11000,
  water: { ocean: 255, lake: 128, land: 0 },
  levels: [{ z: 2, columns: 8, rows: 4 }],
  sources: [{ url: 'https://example.org/etopo.nc', sha256: 'a'.repeat(64) }],
};
class Path {
  points: number[][] = [];
  moveTo(x: number, y: number) {
    this.points.push([x, y]);
  }
  lineTo(x: number, y: number) {
    this.points.push([x, y]);
  }
  addPath(path: Path) {
    this.points.push(...path.points);
  }
}
beforeEach(() => {
  vi.stubGlobal('Path2D', Path);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

type Pixel = (x: number, y: number) => [number, number];
function tile(x: number, y: number, pixel: Pixel, z = 2) {
  const n = grid.tileSize + grid.border * 2;
  const height = 2 ** z * grid.tileSize;
  const width = 2 * height;
  const data = new Uint8ClampedArray(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const col = (x * grid.tileSize + (i % n) - grid.border + width) % width;
    const row = Math.max(
      0,
      Math.min(height - 1, y * grid.tileSize + Math.floor(i / n) - grid.border),
    );
    const [h, water] = pixel(col, row);
    const encoded = h + grid.offset;
    data.set([encoded >> 8, encoded & 255, water, 255], i * 4);
  }
  const strokes = new Map<string, number[][]>();
  const ctx = {
    drawImage: vi.fn(),
    getImageData: vi.fn(() => ({ data })),
    createImageData: () => ({ data: new Uint8ClampedArray(data.length) }),
    putImageData: vi.fn(),
    translate: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    clip: vi.fn(),
    fill: vi.fn(),
    fillStyle: '',
    strokeStyle: '',
    stroke(p: Path) {
      strokes.set(this.strokeStyle, p.points);
    },
  };
  const patch: ReliefPatch = {
    image: {} as HTMLImageElement,
    grid,
    key: { x, y, z },
    canvas: { getContext: () => ctx } as unknown as HTMLCanvasElement,
  };
  return {
    patch,
    ctx,
    reference: () => strokes.get(REFERENCE_COLOUR),
    shore: () => strokes.get(SHORE_COLOUR),
  };
}

// The open sea is four cells past the edge of tile 0, beyond its copied
// border. A low neck extends east across 180° to a ridge before a lake.
const delta: Pixel = (x) => {
  if (x === 43) return [-1, 255];
  if (x >= 44 || x <= 2) return [1, 0];
  if (x === 4) return [-4, 128];
  return [5, 0];
};

it('rejoins date-line neighbours when they arrive and drops outside connections when they leave', () => {
  const east = tile(0, 1, delta);
  const west = tile(7, 1, delta);
  paintReliefCoasts([east.patch], 2);
  expect(east.shore()).toEqual([]);
  expect(east.reference()).toEqual([]);
  expect(paintReliefCoasts([east.patch, west.patch], 2)).toEqual(
    new Set([east.patch.canvas, west.patch.canvas]),
  );
  expect(paintReliefCoasts([east.patch, west.patch], 2)).toEqual(new Set());
  expect(east.shore()).toContainEqual([4.25, 0]);
  expect(east.shore()).toContainEqual([4.25, 9]);
  expect(east.shore()?.every(([x]) => x === 4.25)).toBe(true);
  expect(east.ctx.translate).toHaveBeenCalledWith(0.5, 0.5);
  expect(west.reference()).toContainEqual([3.5, 0]);
  paintReliefCoasts([west.patch, east.patch], 1.5);
  expect(east.shore()).toContainEqual([4.125, 0]);
  paintReliefCoasts([east.patch], 1.5);
  expect(east.shore()).toEqual([]);
  expect(east.ctx.getImageData).toHaveBeenCalledOnce();
  expect(east.ctx.putImageData).toHaveBeenCalledTimes(4);
});

it('connects through multiple rows, stopping at a whole-metre barrier and at a different level', () => {
  const valley: Pixel = (_, y) =>
    y === 2 ? [-2, 255] : y === 7 ? [1, 0] : y >= 15 ? [8, 0] : [0, 0];
  const north = tile(3, 0, valley);
  const middle = tile(3, 1, valley);
  const south = tile(3, 2, valley);
  const group = [south.patch, middle.patch, north.patch];
  paintReliefCoasts(group, 1);
  expect(south.shore()).toEqual([]);
  paintReliefCoasts(group, 1.01);
  expect(south.shore()).toContainEqual([0, 4 + 1.01 / 8]);
  paintReliefCoasts([south.patch, tile(3, 1, valley, 3).patch, north.patch], 1.01);
  expect(south.shore()).toEqual([]);
});

it('respects the ocean class at rounded zero and keeps the reference through a regional gap', () => {
  const coast = tile(0, 0, (x) => [0, x === 0 ? 255 : 0]);
  paintReliefCoasts([coast.patch], 0);
  expect(coast.reference()).toContainEqual([2.5, 0]);
  expect(coast.shore()).toBeUndefined();
  const field = vi.fn(() => ({ regional: null, reason: 'unavailable' as const }));
  paintReliefCoasts([coast.patch], { field, stress: false });
  expect(coast.reference()).toContainEqual([2.5, 0]);
  expect(coast.shore()).toEqual([]);
  expect(field).toHaveBeenCalledWith({ latitude: 86.25, longitude: -176.25 });
  expect(field).toHaveBeenCalledWith({ latitude: 86.25, longitude: 176.25 });
  expect(coast.ctx.fill.mock.calls[0]?.[0]).toMatchObject({ points: [] });
});

it('uses the regional relative level for exposed ground and the upper value only for stress', () => {
  const coast = tile(7, 1, delta);
  const field = () => ({
    regional: {
      median: -0.5,
      low: -1,
      high: 0.5,
      cell: { latitude: 0, longitude: 0 },
      distanceKm: 0,
    },
    reason: null,
  });
  paintReliefCoasts([coast.patch], { field, stress: false });
  expect(coast.shore()).toContainEqual([3.25, 0]);
  expect(coast.ctx.fillStyle).toBe(EXPOSED_COLOUR);
  expect(coast.ctx.clip).toHaveBeenCalledOnce();
  paintReliefCoasts([coast.patch], { field, stress: true });
  expect(coast.shore()).toContainEqual([3.75, 0]);
});

it('leaves unchanged canvases alone as unrelated tiles load and reuses decoded image bytes', () => {
  const coast = tile(7, 1, delta);
  const high = tile(4, 1, () => [50, 0]);
  paintReliefCoasts([coast.patch], 0.5);
  expect(paintReliefCoasts([coast.patch, high.patch], 0.5)).toEqual(new Set([high.patch.canvas]));
  expect(paintReliefCoasts([coast.patch, high.patch], 1)).toEqual(new Set([coast.patch.canvas]));
  const copy = tile(7, 1, delta);
  paintReliefCoasts([{ ...copy.patch, image: coast.patch.image }], 1);
  expect(copy.ctx.getImageData).not.toHaveBeenCalled();
  expect(copy.shore()).toEqual(coast.shore());
});

it('leaves a failed canvas to the coarse fallback', () => {
  const { patch } = tile(0, 0, delta);
  const canvas = { getContext: () => null } as unknown as HTMLCanvasElement;
  expect(() => paintReliefCoasts([{ ...patch, canvas }], 0)).toThrow('Relief canvas unavailable');
  expect(() => paintReliefCoasts([], 0)).not.toThrow();
});
