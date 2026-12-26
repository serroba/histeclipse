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

export type WorkerRequest =
  GroupRequest | BuildRequest | (Omit<BuildRequest, 'pixels'> & { readonly url: string });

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
  const recipe = recipes[request.id];
  return recipe && ((picture) => recipe(picture, request.place, request.galaxy, noPause));
}

/** What `request` builds by its galaxy's recipe in `recipes`, or as a group, and the buffers to
 * hand over. */
export async function answer(
  request: BuildRequest | GroupRequest,
  recipes: Readonly<Record<string, Recipe>> = RECIPES,
): Promise<{ readonly reply: BuildReply; readonly transfer: ArrayBuffer[] }> {
  const volumes = volumesOf(request, recipes);
  if (volumes === undefined) return { reply: { error: `No body for ${request.id}` }, transfer: [] };
  try {
    const { width, height, rgba } = request.pixels;
    const picture = linearPicture(rgba, width, height);
    const bodies = (await volumes(picture)).map(prepareBody);
    return { reply: { bodies }, transfer: buffersOf(bodies) };
  } catch (error) {
    return { reply: { error: String(error) }, transfer: [] };
  }
}
