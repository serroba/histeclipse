/**
 * The selected object in space (#2037, #2038): a nearby galaxy that has a 3D body is built once,
 * from the picture already shown, in a worker (`galaxyBuild.ts`) so the page keeps drawing, and
 * drawn in its place once built (`volumePass.ts`); every other object, and that one until then,
 * is its picture (`picturePass.ts`). The globe's container says which is drawn, for the browser
 * tests: `data-picture-in-space` or `data-body-volume`, its id.
 */

import type { PicturePlace } from '../../closeUp/pictureSpace';
import type { BodyVolume } from '../../closeUp/volume';
import type { Projection } from '../../globe/galaxyProjection';
import type { LayerHost } from '../../globe/layerHost';
import { builtFromPicture } from './bodyModels';
import type { BuildReply, BuildRequest, Pixels } from './galaxyBuild';
import type { GalaxyPlace } from './galaxyVolumes';
import type { Neighbour } from './neighbours';
import { pictureWeight, type PlacedPicture } from './pictureInSpace';
import { picturePass, type Shown } from './picturePass';
import { volumePass } from './volumePass';

/** A picture's pixels, as a canvas gives them. */
export type LoadPicture = (url: string) => Promise<Pixels>;

/** The picture at `url`, read back from a canvas: the same file the flat picture shows. */
export async function picturePixels(url: string): Promise<Pixels> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (context === null) throw new Error('No canvas to read the picture with');
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  return { width: canvas.width, height: canvas.height, rgba: data };
}

/** Builds a nearby galaxy's bodies from its picture. */
export type Build = (request: BuildRequest) => Promise<readonly BodyVolume[]>;

/** The build's worker, a module as Vite bundles it. */
const startWorker = (): Worker =>
  new Worker(new URL('./galaxyBuild.worker.ts', import.meta.url), { type: 'module' });

/**
 * Builds each in a worker of its own, which ends with its build: the page hands over the
 * picture's pixels and takes back the bodies, neither copied. Where no worker starts, the build
 * fails, and the flat picture stays.
 */
export function workerBuild(start: () => Worker = startWorker): Build {
  return (request) =>
    new Promise((resolve, reject) => {
      const worker = start();
      worker.addEventListener('message', (event: MessageEvent<BuildReply>) => {
        worker.terminate();
        const reply = event.data;
        if ('error' in reply) reject(new Error(reply.error));
        else resolve(reply.bodies);
      });
      worker.addEventListener('error', () => {
        worker.terminate();
        reject(new Error('The build’s worker failed'));
      });
      worker.postMessage(request, [request.pixels.rgba.buffer]);
    });
}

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

/** The bodies of nearby galaxies, each built from its picture the first time it is asked for;
 * `built` is called when one is ready to draw. A build that fails leaves the flat picture. */
export function galaxyBodies(
  built: () => void,
  load: LoadPicture = picturePixels,
  build: Build = workerBuild(),
): BodiesOf {
  const bodies = new Map<string, readonly BodyVolume[] | 'building' | 'failed'>();
  async function make(
    galaxy: GalaxyPlace & { readonly id: string },
    url: string,
    placed: PlacedPicture,
  ) {
    try {
      const pixels = await load(url);
      const { id, ra, dec, distanceMly, positionAngle } = galaxy;
      const place = placeOf(placed);
      bodies.set(
        id,
        await build({ id, pixels, place, galaxy: { ra, dec, distanceMly, positionAngle } }),
      );
      built();
    } catch {
      // Its picture stays: the flat one is still true to what is seen.
      bodies.set(galaxy.id, 'failed');
    }
  }
  return (galaxy: GalaxyPlace & { readonly id: string }, url: string, placed: PlacedPicture) => {
    if (!builtFromPicture(galaxy.id)) return null;
    const known = bodies.get(galaxy.id);
    if (known === undefined) {
      bodies.set(galaxy.id, 'building');
      void make(galaxy, url, placed);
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
