/**
 * The selected object in space (#2037, #2038): a nearby galaxy that has a 3D body is built once,
 * from the picture already shown, in a worker (`galaxyBuild.ts`) so the page keeps drawing, and
 * drawn in its place once built (`volumePass.ts`); every other object, and that one until then,
 * is its picture (`picturePass.ts`). The globe's container says which is drawn, for the browser
 * tests: `data-picture-in-space` or `data-body-volume`, its id.
 */

import type { PicturePlace } from '../../closeUp/pictureSpace';
import { loadAndromeda, loadCloseUpSheet } from '../../data/closeUpSheets';
import type { Frame } from '../../closeUp/volume';
import type { Fetch } from '../../util/fetchJson';
import type { PreparedBody } from './volumeMaps';
import type { Projection } from '../../globe/galaxyProjection';
import type { LayerHost } from '../../globe/layerHost';
import { ANDROMEDA } from './andromedaVolume';
import { builtFromPicture } from './bodyModels';
import type { BuildReply, GroupRequest, WorkerRequest, Pixels } from './galaxyBuild';
import type { GalaxyPlace } from './galaxyVolumes';
import type { Neighbour } from './neighbours';
import { famousPictureSky } from './famousPictures';
import { pictureWeight, placePicture, type PlacedPicture } from './pictureInSpace';
import { picturePass, type Shown } from './picturePass';
import { FOREGROUND } from './quintetDistances';
import { frameFurther, INTRUDER_ID, INTRUDER_KPC } from './quintetVolumes';
import { stellarPass } from './stellarPass';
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
export type Build = (request: WorkerRequest) => Promise<readonly PreparedBody[]>;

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
      worker.postMessage(request, 'pixels' in request ? [request.pixels.rgba.buffer] : []);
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
) => readonly PreparedBody[] | null;

/** The bodies of nearby galaxies, each built from its picture the first time it is asked for;
 * `built` is called when one is ready to draw. A build that fails leaves the flat picture. */
export function galaxyBodies(
  built: () => void,
  load: LoadPicture = picturePixels,
  build: Build = workerBuild(),
): BodiesOf {
  const bodies = new Map<string, readonly PreparedBody[] | 'building' | 'failed'>();
  async function make(
    galaxy: GalaxyPlace & { readonly id: string },
    url: string,
    placed: PlacedPicture,
  ) {
    try {
      const { id, ra, dec, distanceMly, positionAngle } = galaxy;
      const place = placeOf(placed);
      const input = { id, place, galaxy: { ra, dec, distanceMly, positionAngle } };
      if (
        id === 'm51' &&
        typeof OffscreenCanvas !== 'undefined' &&
        typeof createImageBitmap === 'function'
      ) {
        const decoded = await build({ ...input, url: new URL(url, document.baseURI).href }).catch(
          async (error: unknown) => {
            // A browser can expose a window canvas without a working 2D worker context.
            if (!(error instanceof Error && error.message === 'Worker decode unavailable'))
              throw error;
            return build({ ...input, pixels: await load(url) });
          },
        );
        bodies.set(id, decoded);
      } else {
        bodies.set(id, await build({ ...input, pixels: await load(url) }));
      }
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

/** The famous object built in 3D from layers of its picture (#2038). */
export const QUINTET = 'stephans-quintet';

/** What its picture's layers build, the group or NGC 7320, the first time asked for: null until
 * then. */
export interface GroupBodies {
  get(placed: PlacedPicture): readonly PreparedBody[] | null;
  /** Try again next time, if it failed: its layers may not have come. */
  leave(): void;
}

/** Andromeda's bodies, built from its maps the first time asked for: null until then. */
export interface MappedBodies {
  get(galaxy: GalaxyPlace): readonly PreparedBody[] | null;
  leave(): void;
}

async function blobPixels(image: Blob, load: LoadPicture): Promise<Pixels> {
  const url = URL.createObjectURL(image);
  try {
    return await load(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Bodies `make` fetches and builds the first time they are asked for, `built` called once they
 * are ready. */
function fetchedBodies<Where>(
  make: (where: Where) => Promise<readonly PreparedBody[]>,
  built: () => void,
) {
  let bodies: readonly PreparedBody[] | 'building' | 'failed' | null = null;
  async function start(where: Where) {
    try {
      bodies = await make(where);
      built();
    } catch {
      // Its picture stays, flat.
      bodies = 'failed';
    }
  }
  return {
    get(where: Where) {
      if (bodies === null) {
        bodies = 'building';
        void start(where);
      }
      return typeof bodies === 'object' ? bodies : null;
    },
    leave() {
      if (bodies === 'failed') bodies = null;
    },
  };
}

export function quintetBodies(
  request: Fetch,
  built: () => void,
  load: LoadPicture = picturePixels,
  build: Build = workerBuild(),
  id: GroupRequest['id'] = QUINTET,
): GroupBodies {
  return fetchedBodies(async (placed: PlacedPicture) => {
    const { width, height, layers, image } = await loadCloseUpSheet(request);
    const pixels = await blobPixels(image, load);
    return build({ id, place: placeOf(placed), pixels, sheet: { width, height, layers } });
  }, built);
}

export function andromedaBodies(
  request: Fetch,
  built: () => void,
  load: LoadPicture = picturePixels,
  build: Build = workerBuild(),
): MappedBodies {
  return fetchedBodies(async ({ ra, dec, distanceMly, positionAngle }: GalaxyPlace) => {
    const { recipe, image } = await loadAndromeda(request);
    const pixels = await blobPixels(image, load);
    const galaxy = { ra, dec, distanceMly, positionAngle };
    return build({ id: ANDROMEDA, pixels, recipe, galaxy });
  }, built);
}

/** Which side of the Quintet NGC 7318B is on: papers disagree (`quintetVolumes.ts`). */
export type IntruderSide = 'behind' | 'front';

/** Draws the selected object, as a body once one is built and otherwise as its picture; gives
 * how much of it shows, from 0 to 1, for its marker to give way. */
export interface ShownInView {
  releaseStellar(): void;
  /** The disc whose card offers views of it face on and edge on, once it is drawn. */
  discFrame(): PreparedBody['frame'] | undefined;
  /** Sets NGC 7318B on one side of the rest of the Quintet. */
  setIntruder(side: IntruderSide): void;
  draw(view: Projection, shown: Shown | null, galaxy: Neighbour | undefined): number;
  dispose(): void;
}

/** NGC 7318B's frame, where it is set away from where it was built: one for each time it is. */
function intruderFrame() {
  let side: IntruderSide = 'behind';
  let moved: ReadonlyMap<string, Frame> | undefined;
  return {
    set(next: IntruderSide) {
      side = next;
    },
    moved(bodies: readonly PreparedBody[]) {
      const body = side === 'front' ? bodies.find(({ id }) => id === INTRUDER_ID) : undefined;
      if (body === undefined) moved = undefined;
      else moved ??= new Map([[body.id, frameFurther(body.frame, -2 * INTRUDER_KPC)]]);
      return moved;
    },
  };
}

/** Where the Quintet's whole picture would be at `galaxy`'s distance, for its layer to be cut
 * from. */
function sheetAt({ distanceMly }: Pick<Neighbour, 'distanceMly'>): PlacedPicture {
  const sky = famousPictureSky(QUINTET);
  if (sky === undefined) throw new Error('The Quintet’s picture has no place on the sky');
  return placePicture(sky, distanceMly);
}

/** The bodies of the selection: the Quintet's, NGC 7320's from the same layers, Andromeda's from
 * its maps, or a galaxy's from its own picture. Leaving any of the first three lets it be asked
 * for again. */
function bodiesShown(
  bodiesOf: BodiesOf,
  group: GroupBodies,
  front: GroupBodies,
  mapped: MappedBodies,
) {
  return (shown: Shown | null, galaxy: Neighbour | undefined) => {
    if (shown?.id === QUINTET) return group.get(shown.placed);
    group.leave();
    if (shown?.id === FOREGROUND && galaxy !== undefined) return front.get(sheetAt(galaxy));
    front.leave();
    if (shown?.id === ANDROMEDA && galaxy !== undefined) return mapped.get(galaxy);
    mapped.leave();
    return shown !== null && 'url' in shown && galaxy !== undefined
      ? bodiesOf(galaxy, shown.url, shown.placed)
      : null;
  };
}

export function shownInView(
  host: Pick<
    LayerHost,
    'drawOver' | 'renderToTexture' | 'requestRender' | 'maxAnisotropy' | 'container'
  >,
  invalidate: () => void,
  request: Fetch,
  bodiesOf: BodiesOf = galaxyBodies(invalidate),
  group: GroupBodies = quintetBodies(request, invalidate),
  front: GroupBodies = quintetBodies(request, invalidate, undefined, undefined, FOREGROUND),
  mapped: MappedBodies = andromedaBodies(request, invalidate),
): ShownInView {
  const pass = picturePass(host);
  const volume = volumePass(host);
  const stellar = stellarPass(host, invalidate);
  let frame: PreparedBody['frame'] | undefined;
  const intruder = intruderFrame();
  const bodiesFor = bodiesShown(bodiesOf, group, front, mapped);
  function drawStellar(view: Projection, shown: Shown) {
    const { dataset } = host.container;
    const middle = view.project(shown.placed.centre);
    const weight = pictureWeight((middle?.scale ?? 0) * view.stretch * shown.placed.extentMly, 1);
    const result = stellar.draw(view, shown.placed, weight);
    if (result === null) return null;
    frame = result;
    if (result === undefined) {
      delete dataset['bodyVolume'];
      return pass.draw(view, shown);
    }
    pass.draw(view, null);
    if (weight > 0) dataset['bodyVolume'] = shown.id;
    else delete dataset['bodyVolume'];
    return weight;
  }
  return {
    releaseStellar() {
      stellar.dispose();
      frame = undefined;
      delete host.container.dataset['bodyVolume'];
    },
    discFrame: () => frame,
    setIntruder(next) {
      intruder.set(next);
      host.requestRender();
    },
    draw(view: Projection, shown: Shown | null, galaxy: Neighbour | undefined): number {
      const { dataset } = host.container;
      if (shown?.id === 'm51' && galaxy?.id === 'm51') {
        const displayed = drawStellar(view, shown);
        if (displayed !== null) return displayed;
      } else stellar.dispose();
      const bodies = bodiesFor(shown, galaxy);
      frame = bodies?.find(({ id }) => id === 'm51' || id === ANDROMEDA)?.frame;
      if (shown === null || bodies === null) {
        delete dataset['bodyVolume'];
        return pass.draw(view, shown);
      }
      pass.draw(view, null);
      const middle = view.project(shown.placed.centre);
      const size = middle === null ? 0 : middle.scale * view.stretch * shown.placed.extentMly;
      // Unlike a flat picture, a body does not fade as it turns: it is round all the way.
      const weight = pictureWeight(size, 1);
      volume.draw(view, bodies, weight, intruder.moved(bodies));
      if (weight > 0) dataset['bodyVolume'] = shown.id;
      else delete dataset['bodyVolume'];
      return weight;
    },
    dispose() {
      delete host.container.dataset['bodyVolume'];
      pass.dispose();
      volume.dispose();
      stellar.dispose();
    },
  };
}
