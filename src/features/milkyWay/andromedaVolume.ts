/**
 * Andromeda (M31) in 3D (#2038), as Viaene et al. (2017) model it: its older stars, young stars
 * and dust as maps turned face on, each a layer of its own thickness, round a flattened bulge.
 * `scripts/andromeda.py` makes the maps from infrared and ultraviolet surveys; here they are read
 * back from their image and set at Andromeda's place. Its north-west side is the nearer: its dust
 * lanes darken it (Dalcanton et al. 2023).
 *
 * Pure: no DOM.
 */

import { nth, type Triple } from '../../closeUp/gaussians';
import { discFrame } from '../../closeUp/pictureSpace';
import type { BodyVolume, FaceMap } from '../../closeUp/volume';
import type { AndromedaRecipe } from '../../data/closeUpSheets';
import type { Pixels } from './galaxyBuild';
import { exponential, towards, type GalaxyPlace } from './galaxyVolumes';

export const ANDROMEDA = 'm31';

/** The square of `image` at `x` as a map: for each texel, `each` channel's worth of its value. */
function mapAt(
  { width, height, rgba }: Pixels,
  { x, white }: { readonly x: number; readonly white: number },
  extent: number,
  each: readonly number[],
): FaceMap {
  const channels = each.length;
  const values = new Float32Array(height * height * channels);
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < height; column++) {
      const value = white * (nth(rgba, 4 * (row * width + x + column)) / 255) ** 2;
      const at = (row * height + column) * channels;
      for (let c = 0; c < channels; c++) values[at + c] = value * nth(each, c);
    }
  }
  return { size: height, extent, channels, values };
}

/** Andromeda from its maps' `pixels`, as `recipe` says, where the catalogue has it. */
export function andromeda(pixels: Pixels, recipe: AndromedaRecipe, galaxy: GalaxyPlace) {
  const { angle, tilt, extent, heights, light, bulge, dustDepth, reddening } = recipe;
  const [old, young, dust] = recipe.maps;
  if (pixels.width < dust.x + pixels.height) throw new Error('Andromeda’s maps are cut short');
  const centre = towards(galaxy.ra, galaxy.dec, galaxy.distanceMly);
  const body: BodyVolume = {
    id: ANDROMEDA,
    frame: discFrame(centre, angle, tilt, angle + 90),
    old: mapAt(pixels, old, extent, light.old),
    young: mapAt(pixels, young, extent, light.young),
    dust: mapAt(pixels, dust, extent, [dustDepth]),
    reddening,
    layers: {
      old: exponential(heights.old),
      young: exponential(heights.young),
      dust: exponential(heights.dust),
    },
    round: bulge.sigmas.map((sigma, index) => ({
      light: light.bulge.map((value) => value * nth(bulge.shares, index)) as unknown as Triple,
      sigma,
      q: bulge.flattening,
    })),
    box: [extent, extent, 8 * heights.old],
    focus: 0.4,
    filtered: true,
    // Seen this steeply its light adds up past white: exposed less, as a photograph would be.
    edgeLight: 0.65,
  };
  return body;
}
