/**
 * A nearby galaxy's 3D body built from its picture (#2038), in a worker of its own
 * (`galaxyBuild.worker.ts`) so that the page keeps drawing: the build takes about two seconds
 * on a desktop, longer on a phone. The page decodes the picture and hands over its pixels;
 * the worker reads them as light, builds the bodies by the galaxy's recipe
 * (`galaxyVolumes.ts`), and hands back their maps' buffers rather than copies.
 *
 * Pure: no DOM.
 */

import { linearPicture, type PicturePlace } from '../../closeUp/pictureSpace';
import type { BodyVolume } from '../../closeUp/volume';
import { sombrero, whirlpool, type GalaxyPlace } from './galaxyVolumes';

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

/** What a build gives back: the bodies, or why there are none. */
export type BuildReply = { readonly bodies: readonly BodyVolume[] } | { readonly error: string };

/** The buffers behind `bodies`' maps, each once, to hand over rather than copy. */
export function buffersOf(bodies: readonly BodyVolume[]): ArrayBuffer[] {
  const buffers = new Set<ArrayBuffer>();
  for (const { old, young, dust } of bodies)
    for (const map of [old, young, dust])
      if (map !== null) buffers.add(map.values.buffer as ArrayBuffer);
  return [...buffers];
}

/** No need to let the page draw between stages: the worker is not the page. */
const noPause = () => Promise.resolve();

/** What `request` builds by its galaxy's recipe in `recipes`, and the buffers to hand over. */
export async function answer(
  request: BuildRequest,
  recipes: Readonly<Record<string, Recipe>> = RECIPES,
): Promise<{ readonly reply: BuildReply; readonly transfer: ArrayBuffer[] }> {
  const recipe = recipes[request.id];
  if (recipe === undefined) return { reply: { error: `No body for ${request.id}` }, transfer: [] };
  try {
    const { width, height, rgba } = request.pixels;
    const picture = linearPicture(rgba, width, height);
    const bodies = await recipe(picture, request.place, request.galaxy, noPause);
    return { reply: { bodies }, transfer: buffersOf(bodies) };
  } catch (error) {
    return { reply: { error: String(error) }, transfer: [] };
  }
}
