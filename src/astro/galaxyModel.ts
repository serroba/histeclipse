/**
 * A model of the Milky Way to look at in 3D: a cloud of points, each population drawn from the
 * shape measured for it, laid in the frame of `milkyWay.ts` (kpc, the centre at the origin, +y
 * towards the Sun, +x the way the Galaxy turns at the Sun, +z towards the north Galactic pole).
 *
 * - The thin and thick discs: exponential in radius and height, with the scale lengths and
 *   heights Bland-Hawthorn & Gerhard (2016) adopt (2.6 and 2.0 kpc; 300 and 900 pc).
 * - The box/peanut bulge: its angle (27°), its axis ratios from above (0.5) and edge on (0.26)
 *   and its scale height (180 pc), from the same review; drawn as an exponential ellipsoid, not
 *   as the peanut it is.
 * - The long bar: 5.0 kpc either side of the centre at 30.5° (28° to 33°), its thin and
 *   superthin parts 180 and 45 pc high (the same review, after Wegg et al. 2015). Its width in
 *   the plane is not measured: it is drawn, as a Gaussian 0.4 kpc wide.
 * - The young stars along the four arms: Reid et al.'s (2019) fitted spirals and widths, and the
 *   19 pc scale height they find for young massive stars.
 *
 * The discs, the bulge and the bar get points in proportion to their stellar masses, so each
 * point stands for about 590,000 Suns; the young stars are drawn many times more numerous
 * than their mass, for they far outshine it.
 *
 * In time, each disc star goes round at the speed of the rotation curve where it is: flat at
 * Θ0 = 236 km/s from 5 kpc out (Reid et al. 2019; Bland-Hawthorn & Gerhard find it nearly flat
 * from 5 to 13 kpc, and it is kept flat beyond), falling straight to the centre inside, where
 * the bar's orbits are far from circles: a simplification. The arms and the bar are patterns the
 * stars pass through, not groups of stars, so they turn as wholes, at their own pattern speeds:
 * 28.2 km/s/kpc for the arms (Dias et al. 2019, from clusters under 50 million years old) and
 * 43 km/s/kpc for the bar (Bland-Hawthorn & Gerhard). They are not wound up by the stars'
 * shear: that would be the winding problem, which spiral arms escape by being patterns.
 *
 * Pure: numbers only, seeded so the same Galaxy is drawn every time.
 */

import { ARMS, armRadius, tangencyAzimuth, type Arm } from './milkyWay';

/** The populations, in the order their points are laid out. */
export const POPULATIONS = ['thin', 'thick', 'bulge', 'bar', 'young'] as const;
export type Population = (typeof POPULATIONS)[number];

/** Bland-Hawthorn & Gerhard (2016): the discs' exponential scale lengths and heights, kpc. */
const THIN = { length: 2.6, height: 0.3 } as const;
const THICK = { length: 2.0, height: 0.9 } as const;
/** The box/peanut bulge: angle, axis ratios from above and edge on, vertical scale height. */
const BULGE = { angleDeg: 27, fromAbove: 0.5, edgeOn: 0.26, height: 0.18 } as const;
/** The long bar: half-length, angle, thin and superthin heights; the drawn width. */
const BAR = {
  halfLength: 5.0,
  angleDeg: 30.5,
  height: 0.18,
  superthinHeight: 0.045,
  drawnWidth: 0.4,
} as const;
/** Reid et al. (2019): young massive stars' scale height, kpc; the arms' widening, kpc/kpc. */
const YOUNG_HEIGHT = 0.019;
const WIDENING = 0.042;

/** Stellar masses, 10⁹ Suns (Bland-Hawthorn & Gerhard 2016): what sets each count. */
const MASSES = { thin: 35, thick: 6, bulge: 15, bar: 10 } as const;
/** The superthin bar's share of the bar's mass (3 of 10 × 10⁹ Suns). */
const SUPERTHIN_SHARE = 0.3;
/** Points per 10⁹ Suns, and the young stars along the arms. */
const PER_BILLION = 1700;
const YOUNG_POINTS = 18_000;
/** How far out the discs are drawn, kpc: their exponentials have fallen to almost nothing. */
const DISC_EDGE = 20;

/** The rotation curve: flat at Θ0, from this radius out, kpc, and straight to the centre inside. */
export const THETA0_KM_S = 236;
const FLAT_FROM_KPC = 5;
/** Pattern speeds, km/s/kpc: the arms (Dias et al. 2019) and the bar (Bland-Hawthorn & Gerhard). */
export const ARM_PATTERN_SPEED = 28.2;
export const BAR_PATTERN_SPEED = 43;
/** Radians a million years per km/s/kpc. */
const RAD_PER_MYR = 1.0227e-3;

/** A small, seeded random number generator (mulberry32): the same Galaxy every time. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number in (0, 1]: never 0, so its logarithm is never infinite. */
function open(random: () => number): number {
  return 1 - random();
}

/** An exponential, either side of zero, with scale `h`. */
function laplace(random: () => number, h: number): number {
  return (random() < 0.5 ? -1 : 1) * -h * Math.log(open(random));
}

/** A standard normal number (Box–Muller). */
function normal(random: () => number): number {
  return Math.sqrt(-2 * Math.log(open(random))) * Math.cos(2 * Math.PI * random());
}

/** A point as laid out today, and what it needs to be turned back in time. */
export interface GalaxyPoint {
  readonly population: Population;
  /** Galactocentric radius in the plane (kpc), azimuth (radians, β: 0 at the Sun), height (kpc). */
  readonly radius: number;
  readonly azimuth: number;
  readonly height: number;
  /** For a young star, the arm it lies along (its index in ARMS); null for the others. */
  readonly arm: number | null;
}

/** The Galaxy's points. */
export interface GalaxyModel {
  readonly count: number;
  readonly points: readonly GalaxyPoint[];
}

const RAD = Math.PI / 180;

/** A disc: exponential in radius (as R e^(−R/h) is spread) and in height. */
function disc(
  random: () => number,
  shape: { length: number; height: number },
  push: (r: number, beta: number, z: number) => void,
  n: number,
): void {
  for (let i = 0; i < n; i++) {
    let r = DISC_EDGE + 1;
    while (r > DISC_EDGE) r = -shape.length * Math.log(open(random) * open(random));
    push(r, 2 * Math.PI * random(), laplace(random, shape.height));
  }
}

/** A point at (x, y) in the plane, as radius and azimuth β (0 towards the Sun, +x positive). */
function polar(x: number, y: number): [number, number] {
  return [Math.hypot(x, y), Math.atan2(x, y)];
}

/** The bulge: an exponential ellipsoid turned to its angle, its scales set by its height. */
function bulge(
  random: () => number,
  push: (r: number, beta: number, z: number) => void,
  n: number,
) {
  const c = BULGE.height;
  const a = c / BULGE.edgeOn;
  const b = a * BULGE.fromAbove;
  const turn = BULGE.angleDeg * RAD;
  for (let i = 0; i < n; i++) {
    // Distance in units of the scales: e^(−m) in 3D spreads m as m² e^(−m), a Gamma(3).
    const m = -Math.log(open(random) * open(random) * open(random));
    const u = 2 * random() - 1;
    const phi = 2 * Math.PI * random();
    const s = Math.sqrt(1 - u * u);
    const along = a * m * s * Math.cos(phi);
    const across = b * m * s * Math.sin(phi);
    // The major axis at `turn` from the Sun–centre line, its near end towards +x.
    const x = along * Math.sin(turn) + across * Math.cos(turn);
    const y = along * Math.cos(turn) - across * Math.sin(turn);
    push(...polar(x, y), c * m * u);
  }
}

/** The long bar: even along its length, a Gaussian across it, its thin and superthin heights. */
function bar(random: () => number, push: (r: number, beta: number, z: number) => void, n: number) {
  const turn = BAR.angleDeg * RAD;
  for (let i = 0; i < n; i++) {
    const along = (2 * random() - 1) * BAR.halfLength;
    const across = normal(random) * BAR.drawnWidth;
    const x = along * Math.sin(turn) + across * Math.cos(turn);
    const y = along * Math.cos(turn) - across * Math.sin(turn);
    const h = random() < SUPERTHIN_SHARE ? BAR.superthinHeight : BAR.height;
    push(...polar(x, y), laplace(random, h));
  }
}

/** An arm's azimuths drawn, degrees: from its tangency, if carried there, to the parallaxes' end. */
function armSpan(arm: Arm): [number, number] {
  return [tangencyAzimuth(arm) ?? arm.beta[0], arm.beta[1]];
}

// Finding a tangency walks the arm. Do it once per arm, not once per particle.
const spansByArm = ARMS.map(armSpan);

/** How near a point is to either end of what is known of its arm: 0 at the end, 1 by a tenth of
 * the way along, so that the arm fades out there rather than stops. */
export function armEnds(arm: number, azimuth: number): number {
  const known = spansByArm[arm];
  if (known === undefined) return 1;
  const [from, to] = known;
  const along = (azimuth / RAD - from) / (to - from);
  const t = Math.min(1, Math.max(0, Math.min(along, 1 - along) / 0.12));
  return t * t * (3 - 2 * t);
}

/**
 * `n` places along the arms, each arm's share by its length: `place` is given the radius and the
 * azimuth (radians) of the arm's middle there, the arm, and the length each stands for, kpc.
 */
export function armsAlong(
  random: () => number,
  n: number,
  place: (r: number, azimuth: number, arm: number, length: number) => void,
): void {
  const spans = ARMS.map((arm) => {
    const [from, to] = armSpan(arm);
    return {
      arm,
      from,
      to,
      length: ((armRadius(arm, from) + armRadius(arm, to)) / 2) * (to - from) * RAD,
    };
  });
  const total = spans.reduce((sum, { length }) => sum + length, 0);
  spans.forEach(({ arm, from, to, length }, index) => {
    const share = Math.round((n * length) / total);
    for (let i = 0; i < share; i++) {
      const beta = from + (to - from) * random();
      place(armRadius(arm, beta), beta * RAD, index, length / share);
    }
  });
}

/** Young stars along the arms, spread by each arm's width. */
function young(
  random: () => number,
  push: (r: number, beta: number, z: number, arm: number) => void,
  n: number,
) {
  armsAlong(random, n, (r, azimuth, index) => {
    const arm = ARMS[index];
    const width = arm === undefined ? 0 : arm.width + WIDENING * (r - arm.rKink);
    push(r + normal(random) * width, azimuth, laplace(random, YOUNG_HEIGHT), index);
  });
}

/** The Galaxy as drawn: the same points every time. */
export function galaxyModel(seed = 20_260_613): GalaxyModel {
  const random = seeded(seed);
  const points: GalaxyPoint[] = [];
  const pusher =
    (population: Population) =>
    (r: number, beta: number, z: number, arm: number | null = null): void => {
      points.push({ population, radius: Math.abs(r), azimuth: beta, height: z, arm });
    };
  disc(random, THIN, pusher('thin'), Math.round(MASSES.thin * PER_BILLION));
  disc(random, THICK, pusher('thick'), Math.round(MASSES.thick * PER_BILLION));
  bulge(random, pusher('bulge'), Math.round(MASSES.bulge * PER_BILLION));
  bar(random, pusher('bar'), Math.round(MASSES.bar * PER_BILLION));
  young(random, pusher('young'), YOUNG_POINTS);
  return { count: points.length, points };
}

/** The rotation curve's speed at `r` kpc, km/s. */
export function circularSpeed(r: number): number {
  return r >= FLAT_FROM_KPC ? THETA0_KM_S : (THETA0_KM_S * r) / FLAT_FROM_KPC;
}

/** How far a star at `r` kpc has gone round in `ma` million years, radians. */
export function angleTurned(r: number, ma: number): number {
  const omega = r >= FLAT_FROM_KPC ? THETA0_KM_S / r : THETA0_KM_S / FLAT_FROM_KPC;
  return omega * RAD_PER_MYR * ma;
}

/** How far a pattern turning at `speed` km/s/kpc has turned in `ma` million years, radians. */
export function patternTurned(speed: number, ma: number): number {
  return speed * RAD_PER_MYR * ma;
}

/**
 * How much of the arms and the bar to show `ma` million years ago: all within the 50 million
 * years the arms' pattern speed was measured over, fading to none by 200. Whether these patterns
 * lasted longer, and where they were, is not known.
 */
export function patternsShown(ma: number): number {
  const back = Math.abs(ma);
  if (back <= 50) return 1;
  if (back >= 200) return 0;
  return 1 - (back - 50) / 150;
}

/**
 * Every point's place `ma` million years ago, xyz in kpc, three numbers each: the disc stars
 * back along the rotation curve, the bar's and the young stars back with their patterns.
 */
export function positionsAt(model: GalaxyModel, ma: number, into?: Float32Array): Float32Array {
  const out = into ?? new Float32Array(model.count * 3);
  const armTurn = patternTurned(ARM_PATTERN_SPEED, ma);
  const barTurn = patternTurned(BAR_PATTERN_SPEED, ma);
  model.points.forEach(({ population, radius, azimuth, height }, i) => {
    const turn =
      population === 'young'
        ? armTurn
        : population === 'bar' || population === 'bulge'
          ? barTurn
          : angleTurned(radius, ma);
    // The Galaxy turns towards +β: back in time is the other way.
    const beta = azimuth - turn;
    out.set([radius * Math.sin(beta), radius * Math.cos(beta), height], i * 3);
  });
  return out;
}
