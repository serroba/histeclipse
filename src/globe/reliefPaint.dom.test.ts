// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { CanvasTexture } from 'three';
import manifest from '../../public/textures/relief-tiles/manifest.json';
import type { ReliefTiles } from '../data/reliefTiles';
import type { TilePatch } from './earthTiles';
import { reliefPaint, type ReliefPatch } from './reliefPaint';

const grid = manifest as ReliefTiles;
function tile(x: number): TilePatch {
  return { key: { x, y: 0, z: 3 }, image: new Image(), uniforms: {} };
}

function draw(patches: readonly ReliefPatch[]) {
  return new Set(patches.map(({ canvas }) => canvas));
}

it('paints each visible group together, retaining the textures until they leave the view', () => {
  const update = reliefPaint();
  const first = tile(0);
  const second = tile(1);
  const paint = vi.fn(draw);
  update(grid, [first], paint);
  const map = first.uniforms['overlayMap']?.value as CanvasTexture;
  expect(map).toBeInstanceOf(CanvasTexture);
  expect(map.image.width).toBe(679);
  expect(first.uniforms['overlayInset']?.value).toBeCloseTo(2 / 679, 8);
  const disposed = vi.spyOn(map, 'dispose');
  update(grid, [first], paint);
  expect(paint).toHaveBeenCalledOnce();
  update(grid, [first, second], paint);
  expect(paint.mock.calls[1]?.[0].map((p) => p.key.x)).toEqual([0, 1]);
  const version = map.version;
  update(grid, [second, first], paint);
  expect(paint).toHaveBeenCalledTimes(2);
  update(grid, [second, first], draw);
  expect(map.version).toBeGreaterThan(version);
  expect(first.uniforms['overlayMap']?.value).toBe(map);
  update(grid, [second], draw);
  expect(disposed).toHaveBeenCalledOnce();
  expect(first.uniforms).toEqual({});
  expect(map.image.width).toBe(0);
  update(grid, []);
  expect(second.uniforms).toEqual({});
});

it('leaves the world overlay in place on a canvas failure and retries on a changed view', () => {
  const update = reliefPaint();
  const first = tile(0);
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const fail = vi.fn(() => {
    throw new Error('readback');
  });
  try {
    update(grid, [first], draw);
    update(grid, [first], fail);
    update(grid, [first], fail);
    expect(fail).toHaveBeenCalledOnce();
    expect(first.uniforms).toEqual({});
    update(grid, [first], draw);
    expect(first.uniforms['overlayMap']?.value).toBeInstanceOf(CanvasTexture);
  } finally {
    warn.mockRestore();
  }
});
