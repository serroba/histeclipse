/**
 * The space view's frame. The scene is Earth-fixed and in Earth radii, with the axes mapped to
 * three.js as the globe maps them (`geo.ts`): x stays, the pole (z) becomes +Y, and y becomes
 * −Z. The Moon and Sun are carried in from J2000 by Earth's rotation at each moment.
 */

import { multiply, transpose, type Matrix3, type Vector3 } from '../astro/matrix';
import { sunlightAt } from '../astro/occultation';
import type { Viewpoint } from '../state/viewState';

export const EARTH_RADIUS_KM = 6378.137;
export const MOON_RADIUS_EARTH_RADII = 1737.4 / EARTH_RADIUS_KM;
export const SUN_RADIUS_EARTH_RADII = 696_000 / EARTH_RADIUS_KM;

/** Equatorial-style (x, y, z with z to the pole) to scene axes. */
export function toScene([x, y, z]: Vector3): Vector3 {
  return [x, z, -y];
}

/** Scene axes back to equatorial-style (x, y, z). */
export function fromScene([x, y, z]: Vector3): Vector3 {
  return [x, -z, y];
}

const SCENE_AXES: Matrix3 = [
  [1, 0, 0],
  [0, 0, 1],
  [0, -1, 0],
];

/** A rotation between equatorial-style frames, expressed in scene axes. */
export function sceneRotation(rotation: Matrix3): Matrix3 {
  return multiply(SCENE_AXES, multiply(rotation, transpose(SCENE_AXES)));
}

/** A geocentric position in km, as scene coordinates in Earth radii. */
export function sceneFromKm(km: Vector3): Vector3 {
  const [x, y, z] = toScene(km);
  return [x / EARTH_RADIUS_KM, y / EARTH_RADIUS_KM, z / EARTH_RADIUS_KM];
}

/**
 * The share of the Sun's disc seen from `eye` past Earth (radius 1, at the origin), both in the
 * scene: 0 from deep in Earth's shadow, as from the Moon in a total lunar eclipse (#1466).
 */
export function sunPastEarth(eye: Vector3, sun: Vector3): number {
  return sunlightAt({
    point: eye,
    sun,
    sunRadius: SUN_RADIUS_EARTH_RADII,
    occluder: [0, 0, 0],
    occluderRadius: 1,
  });
}

/**
 * A body's radius on screen, in pixels. Bodies are always drawn at their true size and
 * distance; this only decides when one is too small to see and needs a marker instead.
 */
export function apparentRadiusPixels(options: {
  readonly radius: number;
  readonly distance: number;
  readonly verticalFovDegrees: number;
  readonly viewportHeight: number;
}): number {
  const { radius, distance, verticalFovDegrees, viewportHeight } = options;
  return (
    (radius * viewportHeight) / (2 * distance * Math.tan((verticalFovDegrees * Math.PI) / 360))
  );
}

/** A body's marker on screen, in pixels. */
/** A box on screen, pixels from the top left. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Whether `box` overlaps none of `placed`. */
export function clearOf(box: Box, placed: readonly Box[]): boolean {
  return placed.every(
    (other) =>
      box.x > other.x + other.w ||
      other.x > box.x + box.w ||
      box.y > other.y + other.h ||
      other.y > box.y + box.h,
  );
}

export interface ScreenMarker {
  readonly name: string;
  readonly x: number;
  readonly y: number;
}

/**
 * The label each marker shows, or null to hide it. Markers within `mergePixels` of an earlier
 * one fold into it, so from far out "Earth and Moon" reads as one point instead of two
 * overlapping names. Earlier markers take precedence.
 */
export function mergeMarkers(
  markers: readonly ScreenMarker[],
  mergePixels: number,
): ReadonlyMap<string, string | null> {
  const groups: { readonly lead: ScreenMarker; readonly names: string[] }[] = [];
  const labels = new Map<string, string | null>();
  for (const marker of markers) {
    const group = groups.find(
      ({ lead }) => Math.hypot(lead.x - marker.x, lead.y - marker.y) < mergePixels,
    );
    if (group === undefined) {
      groups.push({ lead: marker, names: [marker.name] });
    } else {
      group.names.push(marker.name);
      labels.set(marker.name, null);
    }
  }
  for (const { lead, names } of groups) labels.set(lead.name, joinNames(names));
  return labels;
}

/** Names a merged marker lists in full; of more, three are named and the rest counted, so a
 * label fits a phone (#980). Four are all named: "and 1 more" would say no less in no less. */
const MOST_NAMED = 3;

function joinNames(names: readonly string[]): string {
  if (names.length > MOST_NAMED + 1) {
    return `${names.slice(0, MOST_NAMED).join(', ')} and ${String(names.length - MOST_NAMED)} more`;
  }
  const last = names.at(-1) ?? '';
  return names.length < 2 ? last : `${names.slice(0, -1).join(', ')} and ${last}`;
}

/** A body on screen: where, how far from the camera, and its radius in pixels. */
export interface ScreenDisc {
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly distance: number;
  readonly radius: number;
}

/**
 * Names of bodies hidden behind another: a nearer body whose disc on screen, at least
 * `minRadius` pixels across, covers their centre. From Jupiter, Saturn can sit right behind
 * it; its marker should not float on top. A dot-sized disc hides nothing, so a far-off body
 * lined up behind it stays findable.
 */
export function hiddenBehind(discs: readonly ScreenDisc[], minRadius: number): ReadonlySet<string> {
  const hidden = new Set<string>();
  for (const far of discs) {
    const covered = discs.some(
      (near) =>
        near !== far &&
        near.radius >= minRadius &&
        near.distance < far.distance &&
        Math.hypot(near.x - far.x, near.y - far.y) < near.radius,
    );
    if (covered) hidden.add(far.name);
  }
  return hidden;
}

/**
 * Where the camera is, what it looks at, and its field of view on the narrower side; `up` is
 * the way up on screen, the scene's pole (+Y) unless said.
 */
export interface CameraPose {
  readonly eye: Vector3;
  readonly target: Vector3;
  readonly fovDegrees: number;
  readonly up?: Vector3;
}

/** Share of the view's narrower side the looked-at body fills in an attached viewpoint. */
const FRAMED_SHARE = 0.4;
/**
 * How far out from the surface the camera stands, in body radii: just outside Earth's drawn
 * atmosphere. Next to the 60 Earth radii to the Moon, the offset does not change what is seen.
 */
const STANDING_HEIGHT = 1.05;

/**
 * The camera for a viewpoint attached to the bodies, given the Moon's scene position (Earth
 * radii, Earth at the origin). Positions are true; only the lens narrows, like binoculars.
 *
 * From Earth, the camera stands where `observer` (a point on Earth's surface, in the same
 * frame) sees the Moon from, if it is up there: on that place's line of sight, just far enough
 * along it to clear the drawn atmosphere, so the Moon lines up with the Sun exactly as it did
 * there. Otherwise it stands under the Moon.
 */
export function attachedPose(
  viewpoint: Extract<Viewpoint, 'moon-from-earth' | 'earth-from-moon'>,
  moon: Vector3,
  observer: Vector3 | null = null,
): CameraPose {
  const distance = Math.hypot(...moon);
  const toMoon = moon.map((value) => value / distance) as unknown as Vector3;
  if (viewpoint === 'moon-from-earth') {
    const eye = observer === null ? null : alongSight(observer, moon);
    const standing = eye ?? scale(toMoon, STANDING_HEIGHT);
    return {
      eye: standing,
      target: moon,
      fovDegrees: framingFov(
        MOON_RADIUS_EARTH_RADII,
        Math.hypot(...moon.map((value, index) => value - (standing[index] ?? 0))),
      ),
    };
  }
  const height = MOON_RADIUS_EARTH_RADII * STANDING_HEIGHT;
  return {
    eye: scale(toMoon, distance - height),
    target: [0, 0, 0],
    fovDegrees: framingFov(1, distance - height),
  };
}

/** Earth radii framed when looking back at Earth from afar: the Moon's orbit, with room. */
export const EARTH_MOON_FRAME = 70;

/**
 * Looking back at Earth from a body at scene position `body` (Earth radii, Earth at the origin)
 * of `radius` Earth radii: standing just above its surface on the side facing Earth, looking at
 * Earth, the lens narrowed to frame Earth and the Moon's orbit together (#245). Positions are
 * true; only the lens narrows, like a telescope.
 */
export function earthFromPose(body: Vector3, radius: number): CameraPose {
  const distance = Math.hypot(...body);
  const standing = distance - radius * STANDING_HEIGHT;
  return {
    eye: scale(body, standing / distance),
    target: [0, 0, 0],
    fovDegrees: framingFov(Math.min(EARTH_MOON_FRAME, standing * 0.99), standing),
  };
}

/** How high over the Moon the Earthrise is seen from: Apollo 8 and Kaguya flew at some 110 km. */
export const EARTHRISE_HEIGHT_KM = 110;

const DEGREES = Math.PI / 180;

function cross(a: Vector3, b: Vector3): Vector3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot(a: Vector3, b: Vector3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function unit(vector: Vector3): Vector3 {
  return scale(vector, 1 / Math.hypot(...vector));
}

function plus(a: Vector3, b: Vector3): Vector3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

/**
 * Earthrise (#1464): Earth just over the Moon's horizon, as seen from lunar orbit, given the
 * Moon's scene position (Earth radii, Earth at the origin) and its pole in the scene's axes.
 *
 * The Moon keeps one face to Earth, so Earth stands on the horizon only beyond the edge of the
 * near side. The camera is `EARTHRISE_HEIGHT_KM` up, east of the point under Earth along the
 * Moon's equator, just far enough round that Earth's lower edge clears the horizon by half its
 * width; its way up is straight up from the ground there, so the horizon lies level. Positions
 * are true; the lens narrows to frame Earth over the horizon, a third of the view each, as the
 * photographs from orbit (with their long lenses) show it.
 */
export function earthrisePose(moon: Vector3, pole: Vector3): CameraPose {
  const standing = MOON_RADIUS_EARTH_RADII + EARTHRISE_HEIGHT_KM / EARTH_RADIUS_KM;
  const toEarth = unit(scale(moon, -1));
  const east = unit(cross(pole, toEarth));
  // How far the horizon dips below level, and where the camera stands `round` from the point
  // under Earth, its way up.
  const dip = Math.acos(MOON_RADIUS_EARTH_RADII / standing);
  const at = (round: number): { eye: Vector3; upward: Vector3 } => {
    const upward = plus(scale(toEarth, Math.cos(round)), scale(east, Math.sin(round)));
    return { eye: plus(moon, scale(upward, standing)), upward };
  };
  // Earth's half-width from there, and how high its centre stands over the horizon.
  const seen = (round: number): { radius: number; above: number } => {
    const { eye, upward } = at(round);
    const elevation = Math.asin(dot(unit(scale(eye, -1)), upward));
    return { radius: Math.asin(1 / Math.hypot(...eye)), above: elevation + dip };
  };
  // Earth's centre a whole width over the horizon, so its lower edge clears it by half that:
  // from the Moon's centre first, then put right for the camera's 1,850 km off it (a quarter of
  // a degree), each turn round lowering Earth by as much.
  let round = Math.PI / 2 + dip - 2 * seen(Math.PI / 2).radius;
  for (let turn = 0; turn < 3; turn += 1) {
    const { radius, above } = seen(round);
    round += above - 2 * radius;
  }
  const { eye, upward } = at(round);
  const { radius } = seen(round);
  const toEarthFromEye = unit(scale(eye, -1));
  const down = unit(plus(scale(upward, -1), scale(toEarthFromEye, dot(upward, toEarthFromEye))));
  // Look halfway between Earth's centre and the horizon: each a sixth of the view off centre.
  const look = plus(scale(toEarthFromEye, Math.cos(radius)), scale(down, Math.sin(radius)));
  return {
    eye,
    target: plus(eye, scale(look, Math.hypot(...eye))),
    fovDegrees: (6 * radius) / DEGREES,
    up: upward,
  };
}

/** The narrowest lens standing on the Moon, on the narrower side: Earth a seventh of it. */
export const STANDING_FOV_DEGREES = 14;
/** Room kept over Earth and under the horizon when Earth stands high, degrees. */
const STANDING_MARGIN_DEGREES = 2;
/** How far ahead a standing camera looks, Earth radii (50 m): its near plane a metre off. */
const STANDING_LOOK = 50 / (EARTH_RADIUS_KM * 1000);

/**
 * Standing on the Moon (#1465), given its scene position (Earth radii, Earth at the origin), the
 * way up at the place in the scene's axes, and how far the eyes are from the Moon's centre
 * (Earth radii). The camera faces Earth's way, its way up the ground's, so the horizon lies
 * level. Earth up: the view takes in it and the horizon, the horizon low, the lens widening as
 * Earth climbs. Earth down: the horizon a third of the way up, where it will rise. Positions are
 * true; only the lens narrows.
 */
export function standingPose(moon: Vector3, up: Vector3, radius: number): CameraPose {
  const eye = plus(moon, scale(up, radius));
  const toEarth = unit(scale(eye, -1));
  const rise = dot(toEarth, up);
  const level = unit(plus(toEarth, scale(up, -rise)));
  // How high Earth's top edge stands over the level, degrees.
  const top = (Math.asin(rise) + Math.asin(1 / Math.hypot(...eye))) / DEGREES;
  const fov = Math.max(STANDING_FOV_DEGREES, top + 2 * STANDING_MARGIN_DEGREES);
  const pitch = Math.max(top / 2, fov / 6) * DEGREES;
  const look = plus(scale(level, Math.cos(pitch)), scale(up, Math.sin(pitch)));
  return { eye, target: plus(eye, scale(look, STANDING_LOOK)), fovDegrees: fov, up };
}

/**
 * Where the line from `observer` to `moon` leaves the drawn atmosphere, or null if the Moon is
 * below that place's horizon.
 */
function alongSight(observer: Vector3, moon: Vector3): Vector3 | null {
  const sight = moon.map((value, index) => value - (observer[index] ?? 0));
  const length = Math.hypot(...sight);
  const unit = sight.map((value) => value / length);
  const along = observer.reduce((sum, value, index) => sum + value * (unit[index] ?? 0), 0);
  if (along <= 0) return null;
  const squared = observer.reduce((sum, value) => sum + value * value, 0);
  const step = -along + Math.sqrt(along * along - (squared - STANDING_HEIGHT ** 2));
  return observer.map((value, index) => value + step * (unit[index] ?? 0)) as unknown as Vector3;
}

function framingFov(radius: number, distance: number): number {
  return (2 * Math.asin(radius / distance) * 180) / Math.PI / FRAMED_SHARE;
}

function scale([x, y, z]: Vector3, factor: number): Vector3 {
  return [x * factor, y * factor, z * factor];
}

/**
 * A step `t` (0 to 1) along a flight between poses. The eye swings around Earth's centre with
 * its distance changing geometrically, so a flight from the ground to the Moon spends as long
 * on the first Earth radius as on the last fifty. The lens changes geometrically too.
 */
export function blendPose(from: CameraPose, to: CameraPose, t: number): CameraPose {
  const fromRadius = Math.hypot(...from.eye);
  const toRadius = Math.hypot(...to.eye);
  const radius = fromRadius * (toRadius / fromRadius) ** t;
  const direction = slerp(scale(from.eye, 1 / fromRadius), scale(to.eye, 1 / toRadius), t);
  const lerp = (a: number, b: number): number => a + (b - a) * t;
  return {
    eye: scale(direction, radius),
    target: [
      lerp(from.target[0], to.target[0]),
      lerp(from.target[1], to.target[1]),
      lerp(from.target[2], to.target[2]),
    ],
    fovDegrees: from.fovDegrees * (to.fovDegrees / from.fovDegrees) ** t,
    ...((from.up ?? to.up) !== undefined && {
      up: slerp(from.up ?? SCENE_UP, to.up ?? SCENE_UP, t),
    }),
  };
}

/** The scene's pole, the camera's usual way up. */
const SCENE_UP: Vector3 = [0, 1, 0];

/** Spherical interpolation between unit vectors; falls back to a straight blend when parallel. */
function slerp(a: Vector3, b: Vector3, t: number): Vector3 {
  const cosine = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const angle = Math.acos(cosine);
  const sine = Math.sin(angle);
  const [wa, wb] =
    sine < 1e-6 ? [1 - t, t] : [Math.sin((1 - t) * angle) / sine, Math.sin(t * angle) / sine];
  return [wa * a[0] + wb * b[0], wa * a[1] + wb * b[1], wa * a[2] + wb * b[2]];
}
