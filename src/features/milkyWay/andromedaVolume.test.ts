import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { skyAxes, dot } from '../../closeUp/pictureSpace';
import { loadAndromeda, type AndromedaRecipe } from '../../data/closeUpSheets';
import { andromeda } from './andromedaVolume';
import { answer, type Pixels } from './galaxyBuild';
import { NEIGHBOURS } from './neighbours';

const galaxy = NEIGHBOURS.find(({ id }) => id === 'm31');
if (galaxy === undefined) throw new Error('No Andromeda');

const published = async () => {
  const { recipe } = await loadAndromeda((url) =>
    Promise.resolve(
      new Response(
        new Uint8Array(readFileSync('e2e/fixtures/closeup/' + url.slice(url.lastIndexOf('/') + 1))),
      ),
    ),
  );
  return recipe;
};

/** Maps two texels a side: old stars half white, young ones white at one corner, dust white. */
function small(recipe: AndromedaRecipe): { pixels: Pixels; recipe: AndromedaRecipe } {
  const rgba = new Uint8ClampedArray(6 * 2 * 4);
  const set = (x: number, y: number, value: number) =>
    rgba.fill(value, 4 * (6 * y + x), 4 * (6 * y + x) + 3);
  for (const y of [0, 1]) for (const x of [0, 1]) set(x, y, 127.5);
  set(3, 1, 255);
  for (const y of [0, 1]) for (const x of [4, 5]) set(x, y, 255);
  const [old, young, dust] = recipe.maps;
  return {
    pixels: { width: 6, height: 2, rgba },
    recipe: { ...recipe, maps: [old, { ...young, x: 2 }, { ...dust, x: 4 }] },
  };
}

describe('Andromeda from its maps', () => {
  it('reads each map as its share of its white, squared, in its own light', async () => {
    const { pixels, recipe } = small(await published());
    const { old, young, dust, round } = andromeda(pixels, recipe, galaxy);
    const [oldMap, youngMap, dustMap] = recipe.maps;
    expect(old?.values).toHaveLength(12);
    expect(old?.values[1]).toBeCloseTo(oldMap.white * (128 / 255) ** 2 * recipe.light.old[1], 5);
    // Only the corner farther along both its axes is lit.
    expect([...(young?.values ?? [])].slice(0, 9)).toEqual(new Array(9).fill(0));
    expect(young?.values[11]).toBeCloseTo(youngMap.white * recipe.light.young[2], 5);
    expect(dust?.values[0]).toBeCloseTo(dustMap.white * recipe.dustDepth, 5);
    expect(round).toHaveLength(recipe.bulge.sigmas.length);
    expect(round[0]?.light[0]).toBeCloseTo(
      recipe.light.bulge[0] * (recipe.bulge.shares[0] ?? 0),
      5,
    );
  });

  it('lies where the catalogue has it, its north-west side nearer us', async () => {
    const { pixels, recipe } = small(await published());
    const { frame } = andromeda(pixels, recipe, galaxy);
    expect(Math.hypot(...frame.centre)).toBeCloseTo(galaxy.distanceMly, 6);
    const { east, north, out } = skyAxes(frame.centre);
    const [along, across, up] = frame.axes;
    expect((Math.atan2(dot(along, east), dot(along, north)) * 180) / Math.PI).toBeCloseTo(37.7, 3);
    // The side away from us is the south-east.
    expect(dot(across, out)).toBeGreaterThan(0.9);
    expect(dot(across, east)).toBeGreaterThan(0);
    expect(dot(across, north)).toBeLessThan(0);
    expect((Math.acos(-dot(up, out)) * 180) / Math.PI).toBeCloseTo(77.5, 3);
  });

  it('is built in the worker as any other, with a grid to stand in while the view moves', async () => {
    const recipe = await published();
    const pixels = { width: 24, height: 8, rgba: new Uint8ClampedArray(24 * 8 * 4).fill(128) };
    const [old, young, dust] = recipe.maps;
    const maps: AndromedaRecipe['maps'] = [old, { ...young, x: 8 }, { ...dust, x: 16 }];
    const { reply } = await answer({ id: 'm31', pixels, recipe: { ...recipe, maps }, galaxy });
    const [body] = 'bodies' in reply ? reply.bodies : [];
    expect(body).toMatchObject({ id: 'm31', extent: 22 });
    expect(body?.grid).not.toBeNull();
    expect(body?.disc?.levels).toHaveLength(3);
  });

  it('is not built from an image too small for its maps', async () => {
    const { recipe } = small(await published());
    const pixels = { width: 4, height: 2, rgba: new Uint8ClampedArray(32) };
    const { reply } = await answer({ id: 'm31', pixels, recipe, galaxy });
    expect(reply).toEqual({ error: 'Error: Andromeda’s maps are cut short' });
  });
});
