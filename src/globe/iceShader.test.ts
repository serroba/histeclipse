import { RepeatWrapping, RGFormat } from 'three';
import { describe, expect, it } from 'vitest';

import { LAND_NOISE_GRID } from '../deepTime/landScheme';
import { ICE_NOISE_GRID, ICE_SURFACE, iceDetailTexture, iceNoise, redGreen } from './iceShader';
import { sketchTexture } from './sketchShader';

describe('the snowball ice’s look (#1567)', () => {
  it('makes noise over the full range that meets itself across both seams', () => {
    const [columns, rows] = [64, 32];
    const noise = iceNoise(columns, rows);
    expect(Math.min(...noise)).toBe(0);
    expect(Math.max(...noise)).toBe(255);
    const at = (x: number, y: number) => noise[y * columns + x] ?? 0;
    let seam = 0;
    let inside = 0;
    for (let y = 0; y < rows; y += 1) {
      seam = Math.max(seam, Math.abs(at(0, y) - at(columns - 1, y)));
      for (let x = 1; x < columns; x += 1)
        inside = Math.max(inside, Math.abs(at(x, y) - at(x - 1, y)));
    }
    for (let x = 0; x < columns; x += 1) {
      seam = Math.max(seam, Math.abs(at(x, 0) - at(x, rows - 1)));
      for (let y = 1; y < rows; y += 1)
        inside = Math.max(inside, Math.abs(at(x, y) - at(x, y - 1)));
    }
    expect(seam).toBeLessThanOrEqual(inside);
    expect(iceNoise(columns, rows)).toEqual(noise);
  });

  it('packs two fields as red and green', () => {
    expect([...redGreen(Uint8Array.of(1, 2), Uint8Array.of(3, 4))]).toEqual([1, 3, 2, 4]);
  });

  it('rides in green in the sketch’s texture, on its grid, wrapping both ways', () => {
    expect(LAND_NOISE_GRID).toEqual(ICE_NOISE_GRID);
    const { texture } = sketchTexture();
    expect(texture.format).toBe(RGFormat);
    expect(texture.wrapT).toBe(RepeatWrapping);
    const clock = iceDetailTexture();
    expect(clock.wrapS).toBe(RepeatWrapping);
    expect(iceDetailTexture()).toBe(clock);
  });

  it('draws the ice and its dust from that texture alone, adding no sampler', () => {
    expect(ICE_SURFACE).not.toContain('uniform sampler2D');
    expect(ICE_SURFACE).toContain('uniform float iceDust;');
    expect(ICE_SURFACE).toContain('vec3 iceSurface(sampler2D detail, vec2 p)');
  });
});
