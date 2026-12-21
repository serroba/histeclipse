/**
 * The selected object in space (#2037, #2038): a nearby galaxy that has a 3D body is built once,
 * in the browser, from the picture already shown, and drawn in its place once built
 * (`volumePass.ts`); every other object, and that one until then, is its picture
 * (`picturePass.ts`). The globe's container says which is drawn, for the browser tests:
 * `data-picture-in-space` or `data-body-volume`, its id.
 */

import { linearPicture, type Picture, type PicturePlace } from '../../closeUp/pictureSpace';
import type { BodyVolume } from '../../closeUp/volume';
import type { Projection } from '../../globe/galaxyProjection';
import type { LayerHost } from '../../globe/layerHost';
import { sombrero, whirlpool, type GalaxyPlace, type Pause } from './galaxyVolumes';
import type { Neighbour } from './neighbours';
import { pictureWeight, type PlacedPicture } from './pictureInSpace';
import { picturePass, type Shown } from './picturePass';
import { volumePass } from './volumePass';

/** The nearby galaxies drawn in 3D, and how each is built from its picture. */
const RECIPES: Recipes = { m51: whirlpool, m104: sombrero };

/** Whether nearby galaxy `id` has a 3D body. */
export function hasBody(id: string): boolean {
  return id in RECIPES;
}

/** A picture's pixels, in linear light. */
export type LoadPicture = (url: string) => Promise<Picture>;

/** The picture at `url`, read back from a canvas: the same file the flat picture shows. */
export async function picturePixels(url: string): Promise<Picture> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (context === null) throw new Error('No canvas to read the picture with');
  context.drawImage(image, 0, 0);
  return linearPicture(
    context.getImageData(0, 0, canvas.width, canvas.height).data,
    canvas.width,
    canvas.height,
  );
}

/** Lets the page draw a frame between the stages of a build. */
const pause: Pause = () =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

const placeOf = (placed: PlacedPicture): PicturePlace => ({
  centre: [placed.centre.x, placed.centre.y, placed.centre.z],
  right: [placed.right.x, placed.right.y, placed.right.z],
  up: [placed.up.x, placed.up.y, placed.up.z],
});

/** A nearby galaxy's bodies, built the first time asked for: null until then, or for none. */
export type BodiesOf = (
  galaxy: GalaxyPlace & { readonly id: string },
  url: string,
  placed: PlacedPicture,
) => readonly BodyVolume[] | null;

/** How each nearby galaxy with a body is built from its picture. */
export type Recipes = Readonly<Record<string, typeof whirlpool>>;

/** The bodies of nearby galaxies, each built from its picture the first time it is asked for;
 * `built` is called when one is ready to draw. A build that fails leaves the flat picture. */
export function galaxyBodies(
  built: () => void,
  load: LoadPicture = picturePixels,
  recipes: Recipes = RECIPES,
): BodiesOf {
  const bodies = new Map<string, readonly BodyVolume[] | 'building' | 'failed'>();
  async function build(
    galaxy: GalaxyPlace & { readonly id: string },
    url: string,
    placed: PlacedPicture,
  ) {
    const recipe = recipes[galaxy.id];
    try {
      if (recipe === undefined) throw new Error(`No body for ${galaxy.id}`);
      const picture = await load(url);
      await pause();
      bodies.set(galaxy.id, await recipe(picture, placeOf(placed), galaxy, pause));
      built();
    } catch {
      // Its picture stays: the flat one is still true to what is seen.
      bodies.set(galaxy.id, 'failed');
    }
  }
  return (galaxy: GalaxyPlace & { readonly id: string }, url: string, placed: PlacedPicture) => {
    if (!(galaxy.id in recipes)) return null;
    const known = bodies.get(galaxy.id);
    if (known === undefined) {
      bodies.set(galaxy.id, 'building');
      void build(galaxy, url, placed);
    }
    return typeof known === 'object' ? known : null;
  };
}

/** Draws the selected object, as a body once one is built and otherwise as its picture; gives
 * how much of it shows, from 0 to 1, for its marker to give way. */
export interface ShownInView {
  draw(view: Projection, shown: Shown | null, galaxy: Neighbour | undefined): number;
  dispose(): void;
}

export function shownInView(
  host: Pick<
    LayerHost,
    'drawOver' | 'renderToTexture' | 'requestRender' | 'maxAnisotropy' | 'container'
  >,
  invalidate: () => void,
  bodiesOf: BodiesOf = galaxyBodies(invalidate),
): ShownInView {
  const pass = picturePass(host);
  const volume = volumePass(host);
  return {
    draw(view: Projection, shown: Shown | null, galaxy: Neighbour | undefined): number {
      const { dataset } = host.container;
      const bodies =
        shown !== null && 'url' in shown && galaxy !== undefined
          ? bodiesOf(galaxy, shown.url, shown.placed)
          : null;
      if (shown === null || bodies === null) {
        delete dataset['bodyVolume'];
        return pass.draw(view, shown);
      }
      pass.draw(view, null);
      const middle = view.project(shown.placed.centre);
      const size = middle === null ? 0 : middle.scale * view.stretch * shown.placed.extentMly;
      // Unlike a flat picture, a body does not fade as it turns: it is round all the way.
      const weight = pictureWeight(size, 1);
      volume.draw(view, bodies, weight);
      if (weight > 0) dataset['bodyVolume'] = shown.id;
      else delete dataset['bodyVolume'];
      return weight;
    },
    dispose() {
      delete host.container.dataset['bodyVolume'];
      pass.dispose();
      volume.dispose();
    },
  };
}
