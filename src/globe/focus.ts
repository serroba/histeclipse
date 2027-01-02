/**
 * What the camera can centre on and orbit (#796): a body, or a craft held by the spacecraft
 * layer, named `craft:<id>` beside the bodies, or a constellation's figure in 3D, its stars'
 * middle held by its layer, or the black hole at the Galaxy's centre, held by its, or a body
 * beyond the Galaxy gone to, a famous object or a nearby galaxy (#2036), held by the galaxies'. A craft is a
 * few metres across where a body is thousands of kilometres, so the camera's distance is in its
 * own radii either way: half a craft's longest side is its radius. A held point's is Earth's, and
 * it is orbited in J2000 axes, as the Sun is.
 */

import type { PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { closeKey } from '../state/slices/display';
import { DEFAULT_CAMERA, nearestDistance, type Body, type ViewState } from '../state/viewState';
import { followingPulse } from '../state/slices/sheets';
import { OMEGA_CENTAURI } from '../astro/blackHoleNames';
import { BODY_RADIUS } from './bodyRadius';

export type CraftFocus = `craft:${string}`;
/** A point a layer holds in space: a constellation's figure in 3D (one at a time), Sagittarius
 * A*, the black hole at the Galaxy's centre, a body beyond the Galaxy gone to (#2036), or the
 * heart of one whose black hole has been pictured or is modelled, gone to all the way in. */
export type PointFocus = 'figure' | 'centre' | 'close' | 'heart' | `galactic:${string}`;
export type Focus = Body | CraftFocus | PointFocus;

/** The focus naming the craft with GCAT id `id`, in lower case as a link writes it. */
export function craftFocus(id: string): CraftFocus {
  return `craft:${id.toLowerCase()}`;
}

/**
 * What a view centres on: the craft named; else, from Earth, today (in deep time none is drawn),
 * the black hole gone in to, the constellation shown in 3D, or the body beyond the Galaxy gone
 * to; or else the body in focus.
 */
export function focusOf(
  state: Pick<
    ViewState,
    'focus' | 'on' | 'constellation' | 'centre' | 'galactic' | 'close' | 'ma'
  > & { flare?: number | null },
): Focus {
  if (state.on !== null) return craftFocus(state.on.id);
  if (state.focus !== 'earth') return state.focus;
  if (followingPulse(state)) return 'galactic:arrival';
  if (state.galactic !== null) return `galactic:${state.galactic}`;
  if ((state.ma ?? 0) !== 0) return state.focus;
  if (state.centre !== null) return 'centre';
  if (state.constellation !== null) return 'figure';
  return state.close === null ? 'earth' : closeFocus(state.close);
}

/** Those whose close-up goes on in to their black hole: it has been pictured (M87's), or is
 * modelled (`milkyWay/giants/`). */
const TO_THE_HEART: ReadonlySet<string> = new Set([
  'galaxy-m87',
  'famous-ton-618',
  'famous-phoenix-a',
  'famous-holmberg-15a',
]);

/** What a close-up of `close` centres on: the body, or its heart. */
export function closeFocus(close: NonNullable<ViewState['close']>): 'close' | 'heart' {
  return TO_THE_HEART.has(closeKey(close)) ? 'heart' : 'close';
}

/**
 * What a view lets go of to centre on Earth again, from wherever `focusOf` finds it, and the
 * camera there: the flight home says where it is only once it lands, and until then the distance
 * from the thing left would be read as one from Earth.
 */
export const ROUND_EARTH = {
  camera: DEFAULT_CAMERA,
  focus: 'earth',
  on: null,
  galactic: null,
  centre: null,
  constellation: null,
  close: null,
} as const;

/** Whether `focus` is a point a layer holds, not a body or a craft. */
export function isPoint(focus: Focus): focus is PointFocus {
  return (
    focus === 'figure' ||
    focus === 'centre' ||
    focus === 'close' ||
    focus === 'heart' ||
    focus.startsWith('galactic:')
  );
}

export function isCraft(focus: Focus): focus is CraftFocus {
  return focus.startsWith('craft:');
}

/** The nearest the camera comes to a craft, in its radii: just clear of its longest side. */
const CRAFT_NEAREST = 1.3;
/** The nearest it comes to a held point, in Earth radii: a figure's middle some 450 AU, among
 * its stars; the black hole about an AU, a dozen times its horizon's radius, its shadow and ring
 * of light whole in view (`milkyWay/centreLayer.ts`); a body beyond the Galaxy some 6,700
 * light-years, about as far as the smallest galaxy nearby, M32, is across, its picture in space
 * or its outline whole in view (#2037); M87's black hole some 1,500 AU, where the ring the Event
 * Horizon Telescope saw fills two thirds of the view (`milkyWay/heart/m87Pictures.ts`). */
const POINT_NEAREST = {
  figure: 1e7,
  centre: 2.5e4,
  close: 1e13,
  heart: 3.5e7,
};

type Held = keyof typeof POINT_NEAREST;

/** The nearest it comes to a place in the Galaxy: some 670 light-years, its name and those round
 * it in view; but to the middle of a star cluster whose stars are drawn one by one, a third of a
 * light-year, among them (`milkyWay/cluster/`). */
const IN_THE_GALAXY = 1e12;
const IN_THE_CLUSTER = 5e8;
const CLUSTER_FOCUS = `galactic:${OMEGA_CENTAURI.key}`;

/** Whether the way in to `focus` passes one thing after another, each to be seen on the way. */
export function passesMuch(focus: Focus): boolean {
  return focus === 'heart' || focus === CLUSTER_FOCUS;
}

/** The nearest the camera comes to `focus`, in its radii; for Earth, nearer with `tiled`. */
export function nearest(focus: Focus, tiled: boolean): number {
  if (focus === 'galactic:arrival') return 1.15;
  if (focus === CLUSTER_FOCUS) return IN_THE_CLUSTER;
  if (isPoint(focus))
    return focus.startsWith('galactic:') ? IN_THE_GALAXY : POINT_NEAREST[focus as Held];
  return isCraft(focus) ? CRAFT_NEAREST : nearestDistance(focus, tiled);
}

/** The nearest the camera comes to `focus` in `world`: what holds it may say (`holdPoint`). */
export function nearestIn(
  world: Partial<Pick<FocusFrames, 'least'>>,
  focus: Focus,
  tiled: boolean,
): number {
  return world.least?.(focus) ?? nearest(focus, tiled);
}

/** The scene's usual near plane (Earth radii, 638 m), which a craft close up comes inside. */
const NEAR_PLANE = 1e-4;

/**
 * The near plane, a fiftieth of the way to what the camera looks at, never beyond the scene's
 * usual: by a craft a few metres away it comes in to centimetres, where the bodies never need
 * it. The depth buffer is logarithmic, so the far plane stays where it is. Changed only when it
 * is off by more than half again, so a camera that hardly moves does not remake its projection.
 */
export function nearPlane(camera: PerspectiveCamera, distance: number): void {
  const near = Math.min(NEAR_PLANE, distance / 50);
  if (near > 0 && Math.abs(Math.log(near / camera.near)) > 0.5) {
    camera.near = near;
    camera.updateProjectionMatrix();
  }
}

/** Where something in focus is, and how its own axes turn into the scene's. */
export interface FocusFrame {
  readonly position: Vector3;
  readonly rotation: Quaternion;
  /** It stands on the ground: its own up is the view's, and the camera stays above the ground. */
  readonly upright?: boolean;
}

/** A craft where it is now, as the spacecraft layer holds it for the camera. */
export interface CraftFrame extends FocusFrame {
  /** Its GCAT id, in lower case. */
  readonly id: string;
  /** The body it is about, which the view speaks of and leaving it goes back to. */
  readonly about: Body;
  /** Half its longest side, in scene units (Earth radii). */
  readonly radius: number;
}

export interface FocusFrames {
  readonly frame: (focus: Focus) => FocusFrame;
  /** Whether it can be gone to: a body loaded, a craft held. */
  readonly ready: (focus: Focus) => boolean;
  /** Its radius in scene units, the unit of the camera's distance from it. */
  readonly radius: (focus: Focus) => number;
  /** The body the view speaks of: a body itself, or the one a craft is about. */
  readonly body: (focus: Focus) => Body;
  /** Hold a craft where it is now, or none: `moved` carries what rides with it along. */
  readonly hold: (craft: CraftFrame | null) => void;
  /** Hold a point where it is now, in the scene, or none; as `hold` does. `least`: the nearest
   * the camera comes to this one, in Earth radii, where that is its own. */
  readonly holdPoint: (focus: PointFocus, at: Vector3 | null, least?: number) => void;
  /** The nearest the camera comes to a point held, where that is its own. */
  readonly least: (focus: Focus) => number | undefined;
}

/** The bodies' frames as the scene has them, and the one craft and the points held, if any. */
export function focusFrames(
  bodies: { frame(body: Body): FocusFrame; ready(body: Body): boolean },
  moved: (move: () => void) => void = (move) => {
    move();
  },
): FocusFrames {
  let held: CraftFrame | null = null;
  const points = new Map<PointFocus, { readonly at: Vector3; readonly least?: number }>();
  const craftOf = (focus: CraftFocus): CraftFrame | null =>
    held !== null && craftFocus(held.id) === focus ? held : null;
  // A point is orbited in J2000 axes, the Sun's, so the camera does not spin with Earth.
  const pointFrame = (focus: PointFocus): FocusFrame => {
    const at = points.get(focus)?.at;
    return at === undefined
      ? bodies.frame('earth')
      : { position: at, rotation: bodies.frame('sun').rotation };
  };
  return {
    frame: (focus) => {
      if (isPoint(focus)) return pointFrame(focus);
      return isCraft(focus) ? (craftOf(focus) ?? bodies.frame('earth')) : bodies.frame(focus);
    },
    ready: (focus) => {
      if (isPoint(focus)) return points.has(focus);
      return isCraft(focus) ? craftOf(focus) !== null : bodies.ready(focus);
    },
    radius: (focus) => {
      if (isPoint(focus)) return BODY_RADIUS.earth;
      return isCraft(focus) ? (craftOf(focus)?.radius ?? BODY_RADIUS.earth) : BODY_RADIUS[focus];
    },
    body: (focus) => {
      if (isPoint(focus)) return 'earth';
      return isCraft(focus) ? (craftOf(focus)?.about ?? 'earth') : focus;
    },
    hold(craft) {
      moved(() => {
        held = craft;
      });
    },
    holdPoint(focus, at, least) {
      moved(() => {
        if (at === null) points.delete(focus);
        else points.set(focus, { at, ...(least !== undefined && { least }) });
      });
    },
    least: (focus) => (isPoint(focus) ? points.get(focus)?.least : undefined),
  };
}
