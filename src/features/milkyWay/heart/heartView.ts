/**
 * The way in to M87's black hole (#2036): its nested pictures drawn round the camera's own
 * target, the story beside them, and the circle a picked mass would fill. A part of the view
 * beyond the Milky Way (`outerSpace.ts`), which draws it while M87 is gone to.
 */

import { equatorial, type Projection } from '../../../globe/galaxyProjection';
import type { LayerHost } from '../../../globe/layerHost';
import { element } from '../../../ui/dom';
import { CENTRAL_BLACK_HOLES, shadowMicroarcsec, type WeighedMass } from '../centralBlackHoles';
import type { SpaceContext } from '../outerLayer';
import { NEIGHBOURS } from '../neighbours';
import type { PlacedPicture } from '../pictureInSpace';
import { heartStop } from './heartStop';
import { acrossView, M87_NUCLEUS, M87_PICTURES, placeNested, shownAt } from './m87Pictures';
import { M87_WAY_IN, stretchAt, type Stretch } from './m87Story';
import { nestPass } from './nestPass';
import { heartStory } from './story';

/** A picture is fetched once the view is within this many times of where it starts to show. */
const AHEAD = 12;
const MICROARCSEC = Math.PI / 648_000e6;
/** The dot at the black hole's place where no picture shows it, CSS pixels from its middle. */
const BEACON = 14;

/** Where the black hole is, marked while no picture shows it, as far as `strength`, 0 to 1. */
function beacon(
  ctx: CanvasRenderingContext2D,
  { x, y }: { x: number; y: number },
  strength: number,
): void {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, BEACON);
  glow.addColorStop(0, `rgb(255 244 224 / ${String(strength)})`);
  glow.addColorStop(0.2, `rgb(255 196 120 / ${String(0.7 * strength)})`);
  glow.addColorStop(1, 'rgb(255 150 60 / 0%)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - BEACON, y - BEACON, 2 * BEACON, 2 * BEACON);
}

/** A thin circle, dark under light, to be seen on the ring of light and off it. */
function circle(
  ctx: CanvasRenderingContext2D,
  { x, y }: { x: number; y: number },
  radius: number,
): void {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgb(0 0 0 / 55%)';
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#bfe9ff';
  ctx.stroke();
}

/** How far off M87 is, millions of light-years, and its black hole. */
function m87() {
  const galaxy = NEIGHBOURS.find(({ id }) => id === 'm87');
  const hole = CENTRAL_BLACK_HOLES['m87'];
  if (galaxy === undefined || hole === undefined) throw new Error('M87 is not among the galaxies');
  return { distanceMly: galaxy.distanceMly, hole };
}

export interface HeartView {
  readonly story: HTMLElement;
  /** The way on in, for the galaxy's card. */
  readonly entrance: HTMLElement;
  /** Draws M87's pictures, or puts them away when `shown` is false; how much shows. */
  draw(view: Projection, shown: boolean): number;
  /** Over them: the shadow of the mass picked. */
  readonly paint: (ctx: CanvasRenderingContext2D, view: Projection) => void;
  /** The view beyond the Galaxy is left, from wherever in it. */
  leave(): void;
  dispose(): void;
}

export function heartView(
  host: LayerHost,
  camera: Pick<SpaceContext['camera'], 'zoomTo'>,
  invalidate: () => void,
): HeartView {
  const { distanceMly, hole } = m87();
  const placed = new Map<string, PlacedPicture>(
    M87_PICTURES.map((picture) => [picture.id, placeNested(picture, distanceMly)]),
  );
  const pass = nestPass(host);
  const nucleus = equatorial(M87_NUCLEUS.ra, M87_NUCLEUS.dec, distanceMly);
  let picked: WeighedMass | null = null;
  let stretch: Stretch | undefined;
  /** How much of the clearest picture shows. */
  let shows = 0;
  const story = heartStory(hole, {
    to(next) {
      camera.zoomTo(heartStop(next, distanceMly));
    },
    pick(mass) {
      picked = mass;
      invalidate();
    },
  });
  const { dataset } = host.container;
  const leave = () => {
    stretch = undefined;
    story.tell(undefined, 0);
    delete dataset['heart'];
    delete dataset['pictureInSpace'];
  };
  const entrance = element('button', { type: 'button' }, 'Zoom in to its black hole');
  entrance.onclick = () => {
    camera.zoomTo(heartStop(M87_WAY_IN.at(-1) ?? null, distanceMly));
  };
  return {
    story: story.root,
    entrance: element('div', { class: 'sky-actions heart-entrance' }, entrance),
    draw(view, shown) {
      const across = acrossView(view.eye, nucleus);
      stretch = shown ? stretchAt(across) : undefined;
      story.tell(stretch, (across / 206_264.806) * distanceMly * 1e6);
      if (stretch === undefined) delete dataset['heart'];
      else dataset['heart'] = stretch.id;
      shows = 0;
      if (!shown) return 0;
      const sheets = M87_PICTURES.flatMap((picture) => {
        const at = placed.get(picture.id);
        const near = across < picture.shows[0] * AHEAD;
        return at === undefined || !near
          ? []
          : [{ ...picture, placed: at, weight: shownAt(picture, across) }];
      });
      const clearest = sheets.reduce((a, b) => (b.weight > a.weight ? b : a));
      shows = pass.draw(view, sheets);
      if (shows > 0) dataset['pictureInSpace'] = clearest.id;
      else delete dataset['pictureInSpace'];
      return shows;
    },
    paint(ctx, view) {
      if (stretch === undefined) return;
      const middle = view.project(nucleus);
      if (middle === null) return;
      if (shows < 1) beacon(ctx, middle, 1 - shows);
      if (picked === null || stretch.id !== 'hole') return;
      const mly = shadowMicroarcsec(picked) * MICROARCSEC * distanceMly;
      circle(ctx, middle, (middle.scale * view.stretch * mly) / 2);
    },
    leave,
    dispose() {
      pass.dispose();
      leave();
    },
  };
}
