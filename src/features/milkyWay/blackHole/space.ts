/**
 * A black hole and its star laid out for the close-up, to scale: lengths in radii of the black
 * hole's horizon, the black hole at the middle, the star's orbit flat on the stage's floor. What
 * is not measured is filled in here, each marked so the close-up can say it is
 * (`parts.ts`).
 *
 * Pure: numbers only.
 */

import { horizonKm, orbitPoint, rocheLobe, separationAu } from '../../../astro/blackHoleOrbits';
import { SUN_RADIUS_KM } from '../../../astro/stellarSize';
import { J2000_TO_GALACTIC } from '../../../astro/galactic';
import { eccentricAnomaly } from '../../../astro/moonOrbits';
import { KM_PER_AU, skyAxes } from '../../../astro/starOrbits';
import { valueOf, type BlackHole } from '../../../data/blackHoles';
import { blackHoleAt } from '../galaxyBlackHoles';
import { overflow, type Overflow } from '../overflow';
import { sunInModel } from '../galaxyPlacement';
import { transfer, type Transfer } from './transfer';
import { stellarWind, type Wind } from './wind';

export type Triple = readonly [number, number, number];

export interface HoleStar {
  readonly radius: number;
  readonly kelvin: number;
  /** How its width is known: from its light, as wide as the black hole's pull lets it be, or
   * as wide as stars of its mass are. */
  readonly width: 'light' | 'full' | 'mass';
  readonly heat: 'light' | 'mass';
}

export interface HoleOrbit {
  /** Half its long axis. */
  readonly a: number;
  readonly e: number;
  readonly periodDays: number;
  /** Whole: it lies in space as measured, the star where it is on the day. Tilt: only how far
   * it leans is measured. */
  readonly known: 'whole' | 'tilt' | 'none';
  /** The star on Julian day `jd`. */
  readonly at: (jd: number) => Triple;
  /** The star at eccentric anomaly `anomaly`, to draw the way round. */
  readonly point: (anomaly: number) => Triple;
}

export interface HoleSpace {
  readonly hole: BlackHole;
  readonly horizonKm: number;
  readonly star: HoleStar | null;
  readonly stream: (Transfer & { readonly evidence: Overflow }) | null;
  readonly wind: Wind | null;
  /** The July 2018 ejection. The disc keeps turning even if the stream model is unavailable. */
  readonly outburst: { readonly fraction: number; readonly pace: number } | null;
  readonly orbit: HoleOrbit | null;
  /** The disc of gas round one that feeds, from its inner edge to its outer. */
  readonly disc: { readonly inner: number; readonly outer: number } | null;
  /** Ways from the black hole, on the stage's axes: to Earth, and to the Galaxy's centre. */
  readonly toEarth: Triple;
  readonly toCentre: Triple;
  /** Where it is in the Galaxy's model, kpc; and the model's axes on the stage's. */
  readonly inGalaxy: Triple;
  readonly galaxyAxes: readonly [Triple, Triple, Triple];
}

/** The nearest gas can go round one that does not spin without falling in. */
const INNERMOST = 3;
/** How much of the room its pull rules the disc fills. */
const DISC_FILLS = 0.7;
/** Stood in for a star nothing is known of, Suns: like those round the others that feed. */
const USUAL_STAR = 0.5;
/** The tilt drawn where none is measured, degrees: the middle one of orbits lying any way. */
const USUAL_TILT = 60;
/** Where on an orbit a star is put that no one has placed: past the nearest, well clear. */
const STANDING = 2;
const SUN_KELVIN = 5772;

const dot = (a: Triple, b: Triple): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Triple, b: Triple): Triple => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Triple): Triple => {
  const long = Math.hypot(...a) || 1;
  return [a[0] / long, a[1] / long, a[2] / long];
};
const sum = (x: number, a: Triple, y: number, b: Triple, z: number, c: Triple): Triple => [
  x * a[0] + y * b[0] + z * c[0],
  x * a[1] + y * b[1] + z * c[1],
  x * a[2] + y * b[2] + z * c[2],
];

/**
 * The stage's axes in J2000: x to where the star is nearest, y up from its orbit, about which it
 * goes round anticlockwise.
 */
function stageAxes(hole: BlackHole): readonly [Triple, Triple, Triple] {
  const [north, east, away] = skyAxes(hole);
  const { tilt = USUAL_TILT, node = 0, periapsis = 0 } = hole.orbit ?? {};
  const circle = { a: 1, periodDays: 1, eccentricity: 0, tilt, node, periapsis, nearestJd: 0 };
  const inSpace = (anomaly: number): Triple => {
    const [x, y, z] = orbitPoint(circle, anomaly);
    return unit(sum(x, north, y, east, z, away));
  };
  const nearest = inSpace(0);
  const onward = inSpace(Math.PI / 2);
  return [nearest, unit(cross(nearest, onward)), [-onward[0], -onward[1], -onward[2]]];
}

function orbitOf(hole: BlackHole, together: number, horizon: number): HoleOrbit | null {
  const { periodDays, orbit } = hole;
  if (periodDays === null) return null;
  const a = (separationAu(together, periodDays) * KM_PER_AU) / horizon;
  const e = orbit?.eccentricity ?? 0;
  const point = (anomaly: number): Triple => [
    a * (Math.cos(anomaly) - e),
    0,
    -a * Math.sqrt(1 - e * e) * Math.sin(anomaly),
  ];
  const nearestJd = orbit?.nearestJd;
  const known = nearestJd !== undefined ? 'whole' : orbit?.tilt !== undefined ? 'tilt' : 'none';
  return {
    a,
    e,
    periodDays,
    known,
    point,
    at(jd) {
      const turns = (jd - (nearestJd ?? 0)) / periodDays;
      const start = nearestJd === undefined ? STANDING : 0;
      return point(eccentricAnomaly(start + 2 * Math.PI * (turns - Math.floor(turns)), e));
    },
  };
}

function starOf(hole: BlackHole, starSuns: number, orbit: HoleOrbit, horizon: number): HoleStar {
  const { star, kind } = hole;
  // The room it has at its nearest: past this the black hole pulls gas off it.
  const room = rocheLobe(starSuns / valueOf(hole.suns)) * orbit.a * (1 - orbit.e);
  const usual = (starSuns ** 0.8 * SUN_RADIUS_KM) / horizon;
  const width = star?.width;
  const heat = star?.kelvin ?? Math.min(35_000, Math.max(3000, SUN_KELVIN * Math.sqrt(starSuns)));
  return {
    radius:
      width !== undefined
        ? (width * SUN_RADIUS_KM) / horizon
        : kind === 'xray'
          ? room
          : Math.min(room, usual),
    kelvin: heat,
    width: width !== undefined ? 'light' : kind === 'xray' ? 'full' : 'mass',
    heat: star?.kelvin !== undefined ? 'light' : 'mass',
  };
}

/** The Galaxy model's axes (x, y, z) in J2000 (`galaxyPlacement.ts`). */
function modelAxes(): readonly [Triple, Triple, Triple] {
  const [centre, turning, pole] = J2000_TO_GALACTIC as unknown as [Triple, Triple, Triple];
  return [turning, [-centre[0], -centre[1], -centre[2]], pole];
}

/** Check the two catalogue masses against the spectroscopic ratio. */
function donorRatio(hole: BlackHole, evidence: Overflow): number | null {
  if (!hole.star || hole.star.width !== undefined) return null;
  // A one-sided limit is not enough to set the balance point.
  if (
    [hole.suns, hole.star.suns].some(
      ({ best, low, high }) => best === undefined && (low === undefined || high === undefined),
    )
  )
    return null;
  const q = valueOf(hole.star.suns) / valueOf(hole.suns);
  if (Math.abs(q - evidence.ratio) > evidence.uncertainty) return null;
  return q;
}

/** Circular, synchronously rotating pairs only. Keep the ordinary close-up if the
 * catalogue lacks either mass or the measurements no longer support this model. */
function overflowOf(hole: BlackHole, orbit: HoleOrbit | null, lobe: number): HoleSpace['stream'] {
  const evidence = overflow(hole.key);
  if (
    !evidence ||
    hole.kind !== 'xray' ||
    orbit?.e !== 0 ||
    !(orbit.periodDays > 0) ||
    !hole.sources.includes(evidence.spot) ||
    !hole.sources.includes(evidence.star)
  )
    return null;
  const rim = evidence.fills * lobe;
  if (!(rim * orbit.a > INNERMOST)) return null;
  const q = donorRatio(hole, evidence);
  if (q === null) return null;
  const flow = transfer(q / (1 + q), rim);
  if (!flow) return null;
  const bounds = evidence.spotRange;
  const contact = rim / flow.tip;
  if (bounds && (contact < bounds[0] || contact > bounds[1])) return null;
  return { ...flow, evidence };
}

function julyOutburst(hole: BlackHole, orbit: HoleOrbit | null, fraction: number, rim: number) {
  if (hole.key !== 'maxi-j1820' || hole.kind !== 'xray' || orbit?.e !== 0) return null;
  return { fraction, pace: Math.sqrt((1 - fraction) / rim ** 3) };
}

/** Lay `hole` out for the close-up. */
export function holeSpace(hole: BlackHole): HoleSpace {
  const suns = valueOf(hole.suns);
  const horizon = horizonKm(suns);
  const starSuns = hole.star === undefined ? USUAL_STAR : valueOf(hole.star.suns);
  const orbit = orbitOf(hole, suns + starSuns, horizon);
  const lobe = rocheLobe(suns / starSuns);
  const fraction = starSuns / (suns + starSuns);
  const stream = overflowOf(hole, orbit, lobe);
  const outer = stream?.rim ?? DISC_FILLS * lobe;
  const star = orbit === null ? null : starOf(hole, starSuns, orbit, horizon);
  const axes = stageAxes(hole);
  const onStage = (way: Triple): Triple => [
    dot(way, axes[0]),
    dot(way, axes[1]),
    dot(way, axes[2]),
  ];
  const away = skyAxes(hole)[2];
  const [x, y, z] = modelAxes();
  const galaxyAxes = [onStage(x), onStage(y), onStage(z)] as const;
  const inGalaxy = blackHoleAt(
    { ra: hole.ra, dec: hole.dec, kpc: valueOf(hole.kpc) },
    sunInModel(0),
  );
  return {
    hole,
    horizonKm: horizon,
    stream,
    star,
    outburst: julyOutburst(hole, orbit, fraction, outer),
    wind:
      hole.key === 'cygnus-x1' && hole.kind === 'xray' && orbit?.e === 0 && star?.width === 'light'
        ? stellarWind(fraction, outer, star.radius, orbit, horizon)
        : null,
    orbit,
    disc:
      hole.kind === 'xray' && orbit !== null ? { inner: INNERMOST, outer: outer * orbit.a } : null,
    toEarth: onStage([-away[0], -away[1], -away[2]]),
    toCentre: unit(
      sum(-inGalaxy[0], galaxyAxes[0], -inGalaxy[1], galaxyAxes[1], -inGalaxy[2], galaxyAxes[2]),
    ),
    inGalaxy,
    galaxyAxes,
  };
}
