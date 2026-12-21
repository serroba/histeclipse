import { describe, expect, it, vi } from 'vitest';
import type { BodyVolume, FaceMap } from '../../closeUp/volume';
import { builtFromPicture } from './bodyModels';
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
  it('are those whose cards say so', () => {
    for (const { id } of NEIGHBOURS) expect(id in RECIPES, id).toBe(builtFromPicture(id));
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
    expect(reply).toEqual({ bodies: built });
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
    const { reply, transfer } = await answer(request('m51'), {
      m51: () => Promise.reject(new Error('too dark')),
    });
    expect(reply).toEqual({ error: 'Error: too dark' });
    expect(transfer).toEqual([]);
  });

  it('hands back nothing for bodies with no maps', () => {
    expect(buffersOf([body('bare')])).toEqual([]);
  });
});
