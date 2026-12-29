/**
 * A nearby galaxy's 3D body built from its picture (#2038), in a worker of its own
 * (`galaxyBuild.worker.ts`) so that the page keeps drawing: the build takes about two seconds
 * on a desktop, longer on a phone. Pixels come from the worker canvas or the page;
 * the worker reads them as light, builds the bodies by the galaxy's recipe
 * (`galaxyVolumes.ts`), and hands back their maps' buffers rather than copies.
 *
 * Pure: no DOM.
 */

import { linearPicture, type Picture, type PicturePlace } from '../../closeUp/pictureSpace';
import type { BodyVolume } from '../../closeUp/volume';
import type { AndromedaRecipe } from '../../data/closeUpSheets';
import { andromeda } from './andromedaVolume';
import { prepareBody, type PreparedBody } from './volumeMaps';
import { sombrero, whirlpool, type GalaxyPlace } from './galaxyVolumes';
import { foreground, quintet, type Sheet } from './quintetVolumes';

/** A picture's pixels as a canvas gives them: sRGB bytes, RGBA, row by row from the top. */
export interface Pixels {
  readonly width: number;
  readonly height: number;
  readonly rgba: Uint8ClampedArray;
}

/** How a nearby galaxy's bodies are built from its picture. */
export type Recipe = typeof whirlpool;

/** The nearby galaxies drawn in 3D, and how each is built; their cards say so too
 * (`bodyModels.ts`). */
export const RECIPES: Readonly<Record<string, Recipe>> = { m51: whirlpool, m104: sombrero };

/** A build: which galaxy, its picture's pixels and where the picture is in space. */
export interface BuildRequest {
  readonly id: string;
  readonly pixels: Pixels;
  readonly place: PicturePlace;
  readonly galaxy: GalaxyPlace;
}

/** A build from Stephan's Quintet's picture, its layers side by side: the group, or NGC 7320 in
 * front of it; and where the whole picture is, at that distance. */
export interface GroupRequest {
  readonly id: 'stephans-quintet' | 'ngc7320';
  readonly pixels: Pixels;
  readonly place: PicturePlace;
  readonly sheet: Sheet;
}

/** A build of Andromeda, from maps of it already turned face on. */
export interface MapsRequest {
  readonly id: 'm31';
  readonly pixels: Pixels;
  readonly recipe: AndromedaRecipe;
  readonly galaxy: GalaxyPlace;
}

export type WorkerRequest =
  | MapsRequest
  | GroupRequest
  | BuildRequest
  | (Omit<BuildRequest, 'pixels'> & { readonly url: string });

/** What a build gives back: the bodies, or why there are none. */
export type BuildReply = { readonly bodies: readonly PreparedBody[] } | { readonly error: string };

/** The buffers behind `bodies`' maps, each once, to hand over rather than copy. */
export function buffersOf(bodies: readonly PreparedBody[]): ArrayBuffer[] {
  const buffers = new Set<ArrayBuffer>();
  for (const { disc, young, round, grid } of bodies) {
    if (grid) buffers.add(grid.data.buffer);
    for (const map of [disc, young, round])
      if (map !== null) {
        buffers.add(map.data.buffer);
        for (const level of map.levels ?? []) buffers.add(level.data.buffer);
      }
  }
  return [...buffers];
}

/** No need to let the page draw between stages: the worker is not the page. */
const noPause = () => Promise.resolve();

/** How `request` is built from its picture; undefined where there is no recipe for it. */
function volumesOf(
  request: BuildRequest | GroupRequest,
  recipes: Readonly<Record<string, Recipe>>,
): ((picture: Picture) => BodyVolume[] | Promise<BodyVolume[]>) | undefined {
  if ('sheet' in request) {
    const build = request.id === 'ngc7320' ? foreground : quintet;
    return (picture) => build(picture, request.sheet, request.place);
  }
  // Only a galaxy listed here: `recipes[id]` would also find what every object has, `constructor`.
  const recipe = Object.entries(recipes).find(([id]) => id === request.id)?.[1];
  return recipe && ((picture) => recipe(picture, request.place, request.galaxy, noPause));
}

/** The bodies `request` builds: Andromeda from its maps, any other from its picture's light. */
async function built(
  request: BuildRequest | GroupRequest | MapsRequest,
  recipes: Readonly<Record<string, Recipe>>,
): Promise<BodyVolume[] | undefined> {
  if ('recipe' in request) return [andromeda(request.pixels, request.recipe, request.galaxy)];
  const { width, height, rgba } = request.pixels;
  return volumesOf(request, recipes)?.(linearPicture(rgba, width, height));
}

/** What `request` builds by its galaxy's recipe in `recipes`, or as a group, and the buffers to
 * hand over. */
export async function answer(
  request: BuildRequest | GroupRequest | MapsRequest,
  recipes: Readonly<Record<string, Recipe>> = RECIPES,
): Promise<{ readonly reply: BuildReply; readonly transfer: ArrayBuffer[] }> {
  try {
    const volumes = await built(request, recipes);
    if (volumes === undefined)
      return { reply: { error: `No body for ${request.id}` }, transfer: [] };
    const bodies = volumes.map(prepareBody);
    return { reply: { bodies }, transfer: buffersOf(bodies) };
  } catch (error) {
    return { reply: { error: String(error) }, transfer: [] };
  }
}
