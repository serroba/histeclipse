import { describe, expect, it } from 'vitest';
import { anchor } from './fieldStars';
import { palettes } from './gasShader';
import { lightChunk, lightSource, shade } from './light';
import { gasVolume, grid, gridTexture } from './volume';
import type { Cloud } from './cloud';

function cloud(points: [number, number, number, number, number, number][]): Cloud {
  return {
    xyz: Float32Array.from(points.flatMap((p) => p.slice(0, 3))),
    rgb: Float32Array.from(points.flatMap((p) => p.slice(3))),
    sizes: new Float32Array(points.length).fill(0.01),
    landmarks: [],
    light: [0, 0, 0],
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
    // Red and green are left for the columns towards the stars (shade).
    expect(box.data.filter((_, i) => i % 4 !== 3).every((v) => v === 0)).toBe(true);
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

describe('the gas between each voxel and the stars, worked out once', () => {
  it("casts a blob's column on the side away from the stars, not the side towards them", () => {
    // A blob at the centre, in a box set by dark corners; the stars lie far up and to the right.
    const corners = [-1, 1].flatMap((x) =>
      [-1, 1].flatMap((y) =>
        [-1, 1].map((z): [number, number, number, number, number, number] => [x, y, z, 0, 0, 0]),
      ),
    );
    const blob = Array.from(
      { length: 27 },
      (_, i): [number, number, number, number, number, number] => [
        ((i % 3) - 1) * 0.04,
        ((Math.floor(i / 3) % 3) - 1) * 0.04,
        (Math.floor(i / 9) - 1) * 0.04,
        0.3,
        0.2,
        0.1,
      ],
    );
    const { xyz, rgb } = cloud([...corners, ...blob]);
    const box = grid(xyz, rgb, 24);
    const light = [0.62, 0.79, 0.12].map((v) => v / Math.hypot(0.62, 0.79, 0.12));
    shade(box, [Number(light[0]) * 1000, Number(light[1]) * 1000, Number(light[2]) * 1000]);
    const column = (along: number) => {
      const k = (axis: 0 | 1 | 2) =>
        Math.floor(
          ((Number(light[axis]) * along - box.lo[axis]) / (box.hi[axis] - box.lo[axis])) * box.size,
        );
      const cell = (k(0) + k(1) * box.size + k(2) * box.size * box.size) * 4;
      return { dust: Number(box.data[cell]), recombining: Number(box.data[cell + 1]) };
    };
    const shadow = column(-0.2),
      lit = column(0.35);
    expect(shadow.dust).toBeGreaterThan(50);
    expect(shadow.recombining).toBeGreaterThan(20);
    expect(lit.dust).toBeLessThan(10);
    expect(lit.recombining).toBe(0);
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
    expect(lightSource('lagoon')).toEqual(anchor('lagoon'));
    expect(lightSource('carina')).toEqual(anchor('carina'));
    expect(lightSource('sn1987a')).toEqual([0, 0, 0]);
    expect(lightSource('hh47')).toEqual([0, 0, 0]);
  });

  it("weakens the Pillars' light as 1/r², at full strength at their centre", () => {
    // The cluster stands beyond the model, so its light there is measured from the centre.
    expect(lightChunk).toContain('return dot(source,source)/max(dot(d,d),.01);');
    expect(lightChunk).toContain('return 1./(1.+4.*dot(d,d));');
  });
});
