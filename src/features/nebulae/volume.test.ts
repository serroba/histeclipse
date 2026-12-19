import { describe, expect, it } from 'vitest';
import { anchor } from './fieldStars';
import { palettes } from './gasShader';
import { lightSource } from './light';
import { gasVolume, grid, gridTexture } from './volume';
import type { Cloud } from './cloud';

function cloud(points: [number, number, number, number, number, number][]): Cloud {
  return {
    xyz: Float32Array.from(points.flatMap((p) => p.slice(0, 3))),
    rgb: Float32Array.from(points.flatMap((p) => p.slice(3))),
    sizes: new Float32Array(points.length).fill(0.01),
    landmarks: [],
  };
}

describe("a nebula's gas binned into voxels (#1919)", () => {
  it('boxes every point with room to fade, and fills the voxels round the gas', () => {
    const { xyz, rgb } = cloud([
      [-1, 0, 0, 0.1, 0.05, 0],
      [1, 0, 0, 0.1, 0.05, 0],
      [0, 0.5, -0.5, 0.1, 0.05, 0],
    ]);
    const box = grid(xyz, rgb, 16);
    expect(box.lo[0]).toBeLessThan(-1);
    expect(box.hi[0]).toBeGreaterThan(1);
    expect(box.hi[2]).toBeGreaterThan(-0.5);
    expect(box.data).toHaveLength(16 ** 3 * 4);
    const densest = Math.max(...box.data.filter((_, i) => i % 4 === 3));
    expect(densest).toBe(255);
    // The hue is kept with the brightest channel full: amber stays amber.
    const cell = box.data.findIndex((v, i) => i % 4 === 3 && v === 255) - 3;
    expect(box.data[cell]).toBe(255);
    expect(box.data[cell + 1]).toBeGreaterThan(100);
    expect(box.data[cell + 1]).toBeLessThan(160);
    expect(box.data[cell + 2]).toBe(0);
  });

  it('leaves stars and dark points out of the gas', () => {
    const { xyz, rgb } = cloud([
      [0, 0, 0, 3, 3, 3],
      [0.5, 0.5, 0.5, 0, 0, 0],
    ]);
    const box = grid(xyz, rgb, 8);
    expect(box.data.filter((_, i) => i % 4 === 3).every((v) => v === 0)).toBe(true);
    const texture = gridTexture(box);
    expect(texture.image.width).toBe(8);
    texture.dispose();
  });
});

describe('hollow shells filled as solid walls', () => {
  it('closes a gap narrower than the solid radius, and leaves it open without one', () => {
    // A ring of gas round an empty centre, a few voxels across.
    const ring = Array.from(
      { length: 48 },
      (_, i): [number, number, number, number, number, number] => {
        const a = (i / 48) * 2 * Math.PI;
        return [0.3 * Math.cos(a), 0.3 * Math.sin(a), 0, 0.1, 0.05, 0];
      },
    );
    const { xyz, rgb } = cloud(ring);
    const centre = (box: ReturnType<typeof grid>) => {
      const k = (v: number, axis: 0 | 1 | 2) =>
        Math.floor(((v - box.lo[axis]) / (box.hi[axis] - box.lo[axis])) * box.size);
      const cell = k(0, 0) + k(0, 1) * box.size + k(0, 2) * box.size * box.size;
      return Number(box.data[cell * 4 + 3]);
    };
    const open = centre(grid(xyz, rgb, 24, 0));
    const closed = centre(grid(xyz, rgb, 24, 6));
    expect(closed).toBeGreaterThan(open);
    expect(closed).toBeGreaterThan(100);
  });
});

describe('the gas volume material', () => {
  it("colours each nebula's light by its telescope's band and sets its physics", () => {
    const { xyz, rgb } = cloud([
      [0, 0, 0, 0.1, 0.05, 0],
      [0.2, 0.1, 0, 0.1, 0.05, 0],
    ]);
    const box = grid(xyz, rgb, 8);
    const lagoon = gasVolume('lagoon', box, {});
    expect(lagoon.material.defines).toMatchObject({ LAGOON: 1, UV: '3.000', VOXELS: '8.0' });
    expect(lagoon.material.fragmentShader).toContain(
      `const vec3 HYDROGEN=vec3(${palettes.visible.hydrogen.map((v) => v.toFixed(3)).join(',')})`,
    );
    const pillars = gasVolume('pillars', box, {});
    expect(pillars.material.fragmentShader).toContain(
      `const vec3 FRONT=vec3(${palettes.infrared.front.map((v) => v.toFixed(3)).join(',')})`,
    );
    for (const mesh of [lagoon, pillars]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  });
});

describe('where the light comes from', () => {
  it('is the named ionising star for Carina and the Lagoon, the centre otherwise', () => {
    expect(lightSource('lagoon').toArray()).toEqual(anchor('lagoon'));
    expect(lightSource('carina').toArray()).toEqual(anchor('carina'));
    expect(lightSource('sn1987a').toArray()).toEqual([0, 0, 0]);
    expect(lightSource('pillars').length()).toBe(0);
  });
});
