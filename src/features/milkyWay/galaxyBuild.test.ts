import { describe, expect, it, vi } from 'vitest';
import type { BodyVolume, FaceMap } from '../../closeUp/volume';
import { prepareBody } from './volumeMaps';
import { builtFromPicture } from './bodyModels';
import { FOREGROUND } from './quintetDistances';
import { answer, buffersOf, RECIPES, type BuildRequest, type Recipe } from './galaxyBuild';
import { NEIGHBOURS } from './neighbours';

const map = (channels: number): FaceMap => ({
  size: 1,
  extent: 1,
  channels,
  values: new Float32Array(channels),
});

function body(id: string, parts: Partial<BodyVolume> = {}): BodyVolume {
  return {
    id,
    frame: {
      centre: [1, 0, 0],
      axes: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
    },
    old: null,
    young: null,
    dust: null,
    reddening: [1, 1, 1],
    layers: {
      old: { kind: 'exponential', height: 1 },
      young: { kind: 'exponential', height: 1 },
      dust: { kind: 'exponential', height: 1 },
    },
    round: [],
    box: [1, 1, 1],
    focus: 1,
    ...parts,
  };
}

const request = (id: string): BuildRequest => ({
  id,
  // Two pixels, one lit: its light as the build reads it.
  pixels: { width: 2, height: 1, rgba: new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255]) },
  place: { centre: [1, 0, 0], right: [0, 1, 0], up: [0, 0, 1] },
  galaxy: { ra: 0, dec: 0, distanceMly: 1, positionAngle: null },
});

describe('the galaxies built from their pictures', () => {
  // NGC 7320 is built from Stephan's Quintet's layers, by the same worker.
  it('are those whose cards say so', () => {
    for (const { id } of NEIGHBOURS)
      expect(id in RECIPES || id === FOREGROUND, id).toBe(builtFromPicture(id));
  });
});

describe('a build', () => {
  it('reads the pixels as light, builds by the recipe, and hands back every map once', async () => {
    const shared = map(3);
    const built = [
      body('one', { old: shared, young: map(3), dust: map(1) }),
      body('two', { old: shared }),
    ];
    const recipe = vi.fn<Recipe>(() => Promise.resolve(built));
    const { reply, transfer } = await answer(request('m51'), { m51: recipe });
    expect(reply).toEqual({ bodies: built.map(prepareBody) });
    expect(transfer).toHaveLength(3);
    expect(new Set(transfer).size).toBe(3);
    const [picture, place, galaxy, pause] = recipe.mock.lastCall ?? [];
    expect(picture?.rgb[0]).toBeGreaterThan(0.9);
    expect(picture?.rgb[3]).toBe(0);
    expect(place).toEqual(request('m51').place);
    expect(galaxy).toEqual(request('m51').galaxy);
    await expect(pause?.()).resolves.toBeUndefined();
  });

  it('says why when there is no recipe or the recipe fails', async () => {
    expect((await answer(request('m31'))).reply).toEqual({ error: 'No body for m31' });
    // A name every object has is no galaxy either.
    expect((await answer(request('constructor'))).reply).toEqual({
      error: 'No body for constructor',
    });
    const { reply, transfer } = await answer(request('m51'), {
      m51: () => Promise.reject(new Error('too dark')),
    });
    expect(reply).toEqual({ error: 'Error: too dark' });
    expect(transfer).toEqual([]);
  });

  it('packs the dust and signed offsets with the light, and transfers each level once', () => {
    const channel = (value: number) => ({
      size: 4,
      extent: 1,
      channels: 1,
      values: new Float32Array(16).fill(value),
    });
    const light = { ...channel(0), channels: 3, values: new Float32Array(48).fill(1) };
    const bumps = channel(-0.5);
    bumps.values[0] = 0.5;
    const packed = prepareBody(
      body('m51', { old: light, young: light, dust: channel(0.25), bumps }),
    );
    expect(packed.disc?.data[3]).toBe(0x3400);
    expect(packed.young?.levels?.map((level) => level.width)).toEqual([4, 2, 1]);
    expect(packed.young?.levels?.[1]?.data[3]).toBe(0xb400);
    expect(packed.young?.levels?.[1]?.data[7]).toBe(0xb800);
    expect(buffersOf([packed, packed])).toHaveLength(7);
    const grid = packed.grid;
    if (!grid) throw new Error('missing motion grid');
    expect(grid.data.length).toBe(4 * 32);
    // Decode and integrate the worker grid back along its axis.
    let dust = 0;
    for (let i = 3; i < grid.data.length; i += 4)
      dust += (32 * ((grid.data[i] ?? 0) / 255) ** 2 * 2) / 32;
    expect(dust).toBeCloseTo(0.25 * (1 - Math.exp(-1)), 1);
  });

  it('hands back nothing for bodies with no maps', () => {
    expect(buffersOf([prepareBody(body('bare'))])).toEqual([]);
  });
});
