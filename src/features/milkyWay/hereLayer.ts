/**
 * A tap or a click on the whole Galaxy asks what is there (#2334, #2343): its dots are too small
 * and too close to pick one. The tap searches a patch round itself (`hereSearch.ts`) among all
 * the view marks (`hereThings.ts`). One thing there opens at once, as a tap on its name would.
 * Several are listed under "Here" (`hereBody.ts`), in a phone's drawer or a wide screen's side
 * panel, and a ring on the Galaxy shows the patch searched. Nothing there shuts the list back to
 * its row.
 *
 * Only a tap that does not move asks (`taps.ts`): a drag still turns the Galaxy, and a tap on a
 * name is that name's. With the black holes open, a tap on a ring is still that ring's
 * (`blackHoleDots.ts`).
 */

import { Matrix4, Vector3, Vector4 } from 'three';

import type { BlackHole } from '../../data/blackHoles';
import type { StarPoints } from '../../data/nearbyStars';
import type { GlobeLayer, LayerFactory, LayerHost } from '../../globe/layerHost';
import { element } from '../../ui/dom';
import { placementMatrix, sunInModel } from './galaxyPlacement';
import { rowButton, type GalaxyRow } from './galaxyRows';
import type { GalaxyFound } from './hereBody';
import { countWithin, HERE_RADIUS, hereAt, type ScreenPoint } from './hereSearch';
import { galaxyThings, HERE_KINDS, type GalaxyThing } from './hereThings';
import { starsMatrix } from './starsLayer';
import { taps } from './taps';
import { topicAt, type TopicShown } from './topicLight';
import './galaxyHere.css';

type Triple = readonly [number, number, number];

export interface HereInput {
  readonly ma: number;
  readonly sunKm: Triple;
  /** The topic open, `rest` for none; null where the Galaxy is not seen whole, and no tap asks. */
  readonly topic: TopicShown | null;
  /** The black holes as far as their file has come. */
  readonly holes: readonly BlackHole[];
  /** The stars round the Sun, once they are here. */
  readonly stars: StarPoints | null;
  /** Whether the drawer still shows what the last tap found: the ring stays while it does. */
  readonly open: boolean;
}

interface HereDoes {
  /** Several things are there: list them. */
  readonly found: (found: GalaxyFound) => void;
  /** Nothing is there. */
  readonly none: () => void;
  /** What was found is left behind: one of them opened, or the view moved on. */
  readonly gone: () => void;
}

/** How near a black hole's ring a tap must fall to be the ring's, CSS px (`blackHoleDots.ts`). */
const RING_TAP = 22;

/** Places on screen through `clip`, and how far before the camera the one nearest `tap` lies. */
function placer(
  clip: Matrix4,
  [width, height]: ScreenPoint,
  tap: ScreenPoint,
  nearest: { away: number; depth: number },
) {
  const point = new Vector4();
  return {
    place([x, y, z]: Triple): ScreenPoint | null {
      point.set(x, y, z, 1).applyMatrix4(clip);
      if (point.w <= 0) return null;
      const on: ScreenPoint = [
        ((point.x / point.w + 1) * width) / 2,
        ((1 - point.y / point.w) * height) / 2,
      ];
      const away = Math.hypot(on[0] - tap[0], on[1] - tap[1]);
      // In a perspective's clip space, w is the distance before the camera.
      if (away < nearest.away) Object.assign(nearest, { away, depth: point.w });
      return on;
    },
  };
}

/** Whether the tap is on a black hole's ring while they are the open topic: the ring's own. */
function onRing(things: readonly GalaxyThing[], [x, y]: ScreenPoint): boolean {
  return things.some(
    ({ kind, key, at }) =>
      kind === 'black-holes' &&
      key !== 'centre' &&
      at !== null &&
      Math.hypot(at[0] - x, at[1] - y) <= RING_TAP,
  );
}

/** What a tap at `tap` finds, and where in the scene the patch it searched is. */
function search(host: LayerHost, input: HereInput, tap: ScreenPoint) {
  const toScene = host.spaceToScene();
  if (toScene === null) return null;
  const { camera, container } = host;
  const screen: ScreenPoint = [container.clientWidth, container.clientHeight];
  const seen = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const clipOf = (matrix: number[]) => seen.clone().multiply(new Matrix4().fromArray(matrix));
  const nearest = { away: Infinity, depth: 0 };
  const galaxyClip = clipOf(placementMatrix(toScene, sunInModel(0), input.sunKm));
  const galaxy = placer(galaxyClip, screen, tap, nearest);
  const starClip = clipOf(starsMatrix(toScene, input.sunKm));
  const stars = placer(starClip, screen, tap, nearest);
  const things = galaxyThings(
    { place: (at) => galaxy.place(at), placeStar: (at) => stars.place(at) },
    input,
  );
  if (input.topic === 'black-holes' && onRing(things, tap)) return null;
  const measured =
    input.stars === null ? 0 : countWithin(input.stars.positions, starClip.elements, screen, tap);
  const found = hereAt(things, tap, HERE_KINDS, { uncounted: { stars: measured } });
  // The patch stays where it was searched as the view moves: on the tap's line of sight, as
  // far out as the nearest thing found. Worked out before the camera, not through the depth of
  // clip space, which cannot tell one distance from another this far out.
  // A point on the tap's line of sight, before the camera, then out along it that far.
  const along = new Vector3((tap[0] / screen[0]) * 2 - 1, 1 - (tap[1] / screen[1]) * 2, 0.5);
  along.applyMatrix4(camera.projectionMatrixInverse);
  const anchor = along.multiplyScalar(nearest.depth / -along.z).applyMatrix4(camera.matrixWorld);
  return { found, anchor };
}

/** The ring, and a place out of sight to press a line from. */
function mount(host: LayerHost) {
  const ring = element('div', { class: 'galaxy-here-ring', 'aria-hidden': 'true', hidden: '' });
  const size = `${String(HERE_RADIUS * 2)}px`;
  Object.assign(ring.style, { width: size, height: size });
  const press = element('div', { hidden: '' });
  // Under the names of the Sun, the arms and the black holes, as the nebulae's dots are.
  host.container.insertBefore(ring, host.container.querySelector(':scope > .galaxy-labels'));
  host.container.append(press);
  host.pickable(press);
  return { ring, press };
}

export function hereLayer(does: HereDoes): LayerFactory<HereInput | null> {
  return (host): GlobeLayer<HereInput | null> => {
    const { ring, press } = mount(host);
    let input: HereInput | null = null;
    let anchor: Vector3 | null = null;

    /** Whether the whole Galaxy is in view on a phone, where a tap asks. */
    const asking = (): TopicShown | null =>
      input?.ma !== 0 ? null : topicAt(input.topic, host.camera.position.length());

    /** Open the one thing there as a tap on its line in a list would. */
    function open(row: GalaxyRow): void {
      const button = rowButton(row);
      press.replaceChildren(button);
      button.click();
    }

    function ask(x: number, y: number): void {
      if (input === null || asking() === null) return;
      if (host.container.classList.contains('neb-travelling')) return;
      const result = search(host, input, [x, y]);
      if (result === null) return;
      const { found } = result;
      if (found.only !== null) {
        does.gone();
        open(found.only);
      } else if (found.total === 0) does.none();
      else {
        anchor = result.anchor;
        does.found(found);
      }
    }

    /** The ring round the patch, while the drawer lists it and it is before the camera. */
    function draw(): void {
      const at = input?.open === true && anchor !== null ? anchor.clone() : null;
      const before = at !== null && at.clone().applyMatrix4(host.camera.matrixWorldInverse).z < 0;
      ring.hidden = !before;
      if (at === null || !before) return;
      at.project(host.camera);
      const x = ((at.x + 1) / 2) * host.container.clientWidth - HERE_RADIUS;
      const y = ((1 - at.y) / 2) * host.container.clientHeight - HERE_RADIUS;
      ring.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }

    host.afterRender(() => {
      // The camera went in among the stars, or out past the Galaxy: there is no drawer to list in.
      if (input?.open === true && asking() !== 'rest') does.gone();
      draw();
    });
    const detach = taps(host.container, ask);
    return {
      update(next) {
        input = next;
        if (next?.open !== true) anchor = null;
        draw();
      },
      dispose: detach,
    };
  };
}
