import { describe, expect, it } from 'vitest';
import { skyLight, type Gaussian, type Triple } from './gaussians';
import {
  below,
  crossed,
  discAt,
  gather,
  inBox,
  layerAt,
  march,
  mixedThrough,
  reach,
  readMap,
  roundTable,
  stepsAlong,
  trace,
  type BodyVolume,
  type FaceMap,
  type Profile,
} from './volume';

const exponential: Profile = { kind: 'exponential', height: 0.4 };
const slab: Profile = { kind: 'slab', thickness: 0.02 };

/** A map `size` a side over ±`extent` kpc, every texel `value`. */
function even(value: readonly number[], size = 4, extent = 10): FaceMap {
  const values = new Float32Array(size * size * value.length);
  values.forEach((_, at) => {
    values[at] = value[at % value.length] ?? 0;
  });
  return { size, extent, channels: value.length, values };
}

const frame = {
  centre: [10, 0, 0] as Triple,
  axes: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ] as const,
} satisfies BodyVolume['frame'];

function body(parts: Partial<BodyVolume>): BodyVolume {
  return {
    id: 'test',
    frame,
    old: null,
    young: null,
    dust: null,
    reddening: [1, 1, 1],
    layers: { old: exponential, young: exponential, dust: slab },
    round: [],
    box: [12, 12, 6],
    focus: 0.4,
    ...parts,
  };
}

const down: Triple = [0, 0, -1];
const above: Triple = [0.3, -0.2, 50];

describe('a layer up and down', () => {
  it('holds its whole amount, however it spreads', () => {
    for (const profile of [exponential, slab]) {
      expect(below(profile, -20)).toBeCloseTo(0);
      expect(below(profile, 0)).toBeCloseTo(0.5);
      expect(below(profile, 20)).toBeCloseTo(1);
      expect(crossed(profile, 20, -20, 40)).toBeCloseTo(1);
    }
  });

  it('is crossed once a slant’s length, slanted', () => {
    // At 60° from the axis a ray runs twice as far through it.
    expect(crossed(exponential, 10, -10, 40)).toBeCloseTo(2);
    expect(crossed(slab, 1, -1, 4)).toBeCloseTo(2);
  });

  it('is read at its height along a ray in its plane', () => {
    expect(crossed(exponential, 0.2, 0.2, 3)).toBeCloseTo(layerAt(exponential, 0.2) * 3);
    expect(layerAt(slab, 0)).toBeCloseTo(50);
    expect(layerAt(slab, 0.05)).toBe(0);
  });

  it('reaches seven heights, or half a slab', () => {
    expect(reach(exponential)).toBeCloseTo(2.8);
    expect(reach(slab)).toBeCloseTo(0.01);
  });
});

describe('a map seen face on', () => {
  it('reads between its texels and nothing outside it', () => {
    const map: FaceMap = {
      size: 2,
      extent: 1,
      channels: 1,
      values: new Float32Array([0, 2, 4, 6]),
    };
    const value = [0];
    readMap(map, 0, 0, value);
    expect(value[0]).toBeCloseTo(3);
    readMap(map, -0.5, -0.5, value);
    expect(value[0]).toBeCloseTo(0);
    readMap(map, 5, 0, value);
    expect(value[0]).toBe(0);
  });
});

describe('a ray through a body', () => {
  it('finds where it enters and leaves the box, or misses it', () => {
    expect(inBox([1, 1, 1], [-5, 0, 0], [1, 0, 0])).toEqual([4, 6]);
    expect(inBox([1, 1, 1], [-5, 3, 0], [1, 0, 0])).toBeNull();
    expect(inBox([1, 1, 1], [5, 0, 0], [1, 0, 0])).toBeNull();
  });

  it('crowds its steps round the middle', () => {
    const marks = stepsAlong(0, 10, 5, 0.5, 8);
    expect(marks).toHaveLength(9);
    expect(marks[0]).toBe(0);
    expect(marks[8]).toBe(10);
    const gaps = marks.slice(1).map((mark, index) => mark - (marks[index] ?? 0));
    expect(Math.min(...gaps)).toBeLessThan(Math.max(...gaps) / 3);
  });

  it('reads the disc where it crosses the plane in the piece', () => {
    expect(discAt(1, -1, 0, 2, 0.5)).toBeCloseTo(1);
    expect(discAt(1, -1, 0, 0.5, 0.25)).toBeCloseTo(0.5);
    expect(discAt(1, 0, 0, 2, 0.5)).toBe(0.5);
  });

  it('gives a face-on disc’s light back, seen straight on', () => {
    const traced = trace(body({ old: even([0.5, 0.4, 0.3]) }), above, down);
    expect(traced.light[0]).toBeCloseTo(0.5, 3);
    expect(traced.light[2]).toBeCloseTo(0.3, 3);
    expect(traced.through).toEqual([1, 1, 1]);
  });

  it('dims what is behind by its dust, redder light less', () => {
    const traced = trace(body({ dust: even([0.8]), reddening: [0.75, 1, 1.3] }), above, down);
    expect(traced.through[1]).toBeCloseTo(Math.exp(-0.8), 3);
    expect(traced.through[0]).toBeCloseTo(Math.exp(-0.6), 3);
    expect(traced.through[2]).toBeCloseTo(Math.exp(-1.04), 3);
  });

  it('gives a round part’s light as it is seen on the sky', () => {
    const round: Gaussian[] = [{ light: [1, 2, 3], sigma: 1, q: 0.5 }];
    const traced = trace(body({ round }), [0, 0, 40], down, 96);
    expect(traced.light[1]).toBeCloseTo(skyLight(round, 0, 0, 0, 1), 2);
  });

  it('gathers nothing where it misses the body', () => {
    const marched = march(body({ old: even([1, 1, 1]) }), [0, 50, 50], [0, 0, -1]);
    expect(gather(marched, [1, 1, 1]).light).toEqual([0, 0, 0]);
  });

  it('dims light behind dust more as the dust deepens', () => {
    const marched = march(body({ old: even([1, 1, 1]), dust: even([1]) }), above, down);
    const thin = gather(marched, [1, 1, 1], 0.1).light[1];
    const thick = gather(marched, [1, 1, 1], 10).light[1];
    expect(thick).toBeLessThan(thin);
    // The stars above the dust still shine: half of them.
    expect(thick).toBeGreaterThan(0.4);
  });
});

describe('stars mixed with dust', () => {
  it('shine through whole with no dust, about half behind a thin deep sheet', () => {
    expect(mixedThrough(exponential, slab, 0, 1)).toBeCloseTo(1, 2);
    expect(mixedThrough(exponential, slab, 50, 1)).toBeCloseTo(0.5, 1);
    expect(mixedThrough(exponential, exponential, 2, 0.5)).toBeLessThan(
      mixedThrough(exponential, exponential, 2, 1),
    );
  });
});

describe('a round part for the GPU', () => {
  it('is brightest at its centre, its logarithm stored', () => {
    const table = roundTable([{ light: [1, 1, 1], sigma: 1, q: 0.5 }], 4, 4, 2);
    expect(table).toHaveLength(64);
    expect(table[3]).toBe(1);
    expect(table[0]).toBeGreaterThan(table[4 * 15] ?? 0);
    expect(roundTable([], 2, 1, 1).every((value, at) => (at % 4 === 3 ? value === 1 : true))).toBe(
      true,
    );
  });
});
