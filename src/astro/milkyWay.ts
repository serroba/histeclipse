/**
 * The Sun's place in the Milky Way, face on: the spiral arms as Reid et al. (2019) fitted them to
 * the parallaxes of massive young stars (their Table 2), the long bar after Wegg, Gerhard &
 * Portail (2015), and the Sun's distance from the centre and height above the plane (Reid et al.
 * 2019, fit A5, the one they adopt).
 *
 * Each arm is a log-periodic spiral with a kink: ln(R / R_kink) = −(β − β_kink) tan ψ, with
 * pitch angle ψ< up to the kink's azimuth and ψ> beyond it. β is the Galactocentric azimuth,
 * 0 towards the Sun and growing in the direction the Galaxy turns.
 *
 * Frame, in kpc, seen from the north Galactic pole: the centre at the origin, the Sun on +y,
 * +x the way the Galaxy turns at the Sun (towards Galactic longitude 90°). The Galaxy turns
 * clockwise seen so.
 *
 * Pure: no DOM.
 */

/** The Sun's distance from the Galactic centre, kpc: the arms were fitted assuming it. */
export const R0_KPC = 8.15;
/** The Sun's height above the Galaxy's midplane, pc, and its 1σ uncertainty. */
export const Z_SUN_PC = { value: 5.5, sigma: 5.8 } as const;
/** How fast the Sun goes round, km/s: the circular speed (Θ0) plus its own motion (V☉), fit A5. */
export const SUN_SPEED_KM_S = 247;
/** Light-years in a kiloparsec. */
export const LY_PER_KPC = 3261.56;

/** The long bar (Wegg et al. 2015): half its length, kpc, and its angle to the Sun–centre line. */
const BAR = { halfLengthKpc: 5.0, angleDeg: { low: 28, high: 33 } } as const;

export interface Arm {
  readonly id: string;
  readonly name: string;
  /** The range of azimuth the parallaxes reach, degrees. */
  readonly beta: readonly [number, number];
  readonly betaKink: number;
  readonly rKink: number;
  /** Pitch angles, degrees, up to the kink and beyond it. */
  readonly psiBefore: number;
  readonly psiAfter: number;
  /** The arm's width (Gaussian 1σ) at R_kink, kpc. */
  readonly width: number;
  /**
   * The Galactic longitude of its tangency in the fourth quadrant, degrees, where the fit was
   * held to the tangencies seen in CO and H I; none for the arms the parallaxes cover.
   */
  readonly tangency?: number;
}

/** Reid et al. (2019), Table 2. */
export const ARMS: readonly Arm[] = [
  {
    id: 'threeKpc',
    name: '3-kpc arm',
    beta: [15, 18],
    betaKink: 15,
    rKink: 3.52,
    psiBefore: -4.2,
    psiAfter: -4.2,
    width: 0.18,
    tangency: 337.0,
  },
  {
    id: 'norma',
    name: 'Norma arm',
    beta: [5, 54],
    betaKink: 18,
    rKink: 4.46,
    psiBefore: -1.0,
    psiAfter: 19.5,
    width: 0.14,
    tangency: 327.5,
  },
  {
    id: 'scutumCentaurus',
    name: 'Scutum–Centaurus arm',
    beta: [0, 104],
    betaKink: 23,
    rKink: 4.91,
    psiBefore: 14.1,
    psiAfter: 12.1,
    width: 0.23,
    tangency: 306.1,
  },
  {
    id: 'sagittariusCarina',
    name: 'Sagittarius–Carina arm',
    beta: [2, 97],
    betaKink: 24,
    rKink: 6.04,
    psiBefore: 17.1,
    psiAfter: 1.0,
    width: 0.27,
    tangency: 285.6,
  },
  {
    id: 'local',
    name: 'Local arm',
    beta: [-8, 34],
    betaKink: 9,
    rKink: 8.26,
    psiBefore: 11.4,
    psiAfter: 11.4,
    width: 0.31,
  },
  {
    id: 'perseus',
    name: 'Perseus arm',
    beta: [-23, 115],
    betaKink: 40,
    rKink: 8.87,
    psiBefore: 10.3,
    psiAfter: 8.7,
    width: 0.35,
  },
  {
    id: 'outer',
    name: 'Outer arm',
    beta: [-16, 71],
    betaKink: 18,
    rKink: 12.24,
    psiBefore: 3.0,
    psiAfter: 9.4,
    width: 0.65,
  },
];

const RAD = Math.PI / 180;
/** How the arms widen outwards, kpc per kpc (Reid et al. 2019, after Reid et al. 2014). */
const WIDENING = 0.042;

export type Point = readonly [number, number];

/** An arm's radius at azimuth `beta`, degrees, kpc. */
export function armRadius(arm: Arm, beta: number): number {
  const psi = beta <= arm.betaKink ? arm.psiBefore : arm.psiAfter;
  return arm.rKink * Math.exp(-(beta - arm.betaKink) * RAD * Math.tan(psi * RAD));
}

/** Where radius `r` at azimuth `beta`, degrees, lies in the frame. */
export function placed(r: number, beta: number): Point {
  return [r * Math.sin(beta * RAD), r * Math.cos(beta * RAD)];
}

/** The Sun, in the frame. */
export const SUN: Point = [0, R0_KPC];

/** The Galactic longitude, degrees from 0 to 360, at which the Sun sees `point`. */
export function longitudeOf(point: Point): number {
  const dx = point[0] - SUN[0];
  const dy = point[1] - SUN[1];
  const l = Math.atan2(dx, -dy) / RAD;
  return (l + 360) % 360;
}

/** Points along an arm from azimuth `from` to `to`, degrees, a degree or so apart. */
function along(arm: Arm, from: number, to: number): Point[] {
  const steps = Math.max(1, Math.ceil(Math.abs(to - from)));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const beta = from + ((to - from) * i) / steps;
    return placed(armRadius(arm, beta), beta);
  });
}

/**
 * The azimuth, degrees, at which an arm meets its line of sight in the fourth quadrant: as β
 * falls below the parallaxes' range the arm's longitude, seen from the Sun, falls to a least
 * value there and turns back. Null for an arm with no such tangency.
 */
export function tangencyAzimuth(arm: Arm): number | null {
  if (arm.tangency === undefined) return null;
  // Longitudes from −180° to 180°: the arm, followed back from the parallaxes, crosses 0°.
  const signed = (beta: number): number => {
    const l = longitudeOf(placed(armRadius(arm, beta), beta));
    return l > 180 ? l - 360 : l;
  };
  let best = arm.beta[0];
  let least = signed(best);
  for (let beta = arm.beta[0]; beta >= arm.beta[0] - 180; beta -= 0.25) {
    const l = signed(beta);
    if (l < least) {
      least = l;
      best = beta;
    } else if (l > least + 0.5) break;
  }
  return best;
}

/** An arm as drawn: where the parallaxes reach, and on to its tangency, which they do not. */
export interface ArmDrawn {
  readonly arm: Arm;
  readonly measured: readonly Point[];
  readonly extended: readonly Point[];
  /** Its band, ±1σ of its width either side, as one closed outline. */
  readonly band: readonly Point[];
}

/** Each arm as drawn. */
export function armsDrawn(arms: readonly Arm[] = ARMS): ArmDrawn[] {
  return arms.map((arm) => {
    const tangent = tangencyAzimuth(arm);
    const from = tangent ?? arm.beta[0];
    const outline = (side: 1 | -1, a: number, b: number): Point[] => {
      const steps = Math.max(1, Math.ceil(Math.abs(b - a)));
      return Array.from({ length: steps + 1 }, (_, i) => {
        const beta = a + ((b - a) * i) / steps;
        const r = armRadius(arm, beta);
        const w = arm.width + WIDENING * (r - arm.rKink);
        return placed(r + side * w, beta);
      });
    };
    return {
      arm,
      measured: along(arm, arm.beta[0], arm.beta[1]),
      extended: tangent === null ? [] : along(arm, tangent, arm.beta[0]),
      band: [...outline(1, from, arm.beta[1]), ...outline(-1, arm.beta[1], from)],
    };
  });
}

/** The bar's two ends, kpc, at `angle` degrees from the Sun–centre line: the near end first. */
export function barEnds(
  angle: number = (BAR.angleDeg.low + BAR.angleDeg.high) / 2,
): [Point, Point] {
  // Its near end lies at positive longitudes, towards the way the Galaxy turns.
  const near = placed(BAR.halfLengthKpc, angle);
  return [near, [-near[0], -near[1]]];
}

/** How long the Sun takes to go round once, in millions of years, at a steady speed. */
export function galacticYearMyr(r0Kpc = R0_KPC, speedKmS = SUN_SPEED_KM_S): number {
  const KM_PER_KPC = 3.085_677_581e16;
  const SECONDS_PER_MYR = 3.155_76e13;
  return (2 * Math.PI * r0Kpc * KM_PER_KPC) / speedKmS / SECONDS_PER_MYR;
}

/**
 * The Sun's angular speed round the centre, km/s per kpc: (Θ0 + V☉) / R0 = 30.32 ± 0.27, which
 * Reid et al. (2019) find the parallaxes constrain more tightly than either part.
 */
const ANGULAR_SPEED_KM_S_KPC = 30.32;
/** Radians a million years per km/s per kpc. */
const RAD_PER_MYR = 1.0227e-3;

/**
 * How far back round its orbit the Sun was `ma` million years ago, degrees, on a circle at a
 * steady angular speed: the reader's idealisation, not its true path.
 */
export function sunAngleBack(ma: number): number {
  return (ma * ANGULAR_SPEED_KM_S_KPC * RAD_PER_MYR * 180) / Math.PI;
}

/** Where the Sun was `ma` million years ago, in the frame, on that circle. */
export function sunAt(ma: number): Point {
  // The Galaxy turns towards +β: back in time is the other way.
  return placed(R0_KPC, -sunAngleBack(ma));
}

/** How many times round the Sun has gone in `ma` million years. */
export function orbitsSince(ma: number): number {
  return sunAngleBack(ma) / 360;
}

/** Labels shared by the point in focus, the rail and the cards. */
export const STELLAR_NAMES = {
  'gaia-bh1': 'Gaia BH1',
  'gaia-bh3': 'Gaia BH3',
  'cygnus-x1': 'Cygnus X-1',
} as const;

export function galacticName(id: string | null): string | undefined {
  if (id !== null && Object.hasOwn(STELLAR_NAMES, id))
    return STELLAR_NAMES[id as keyof typeof STELLAR_NAMES];
  return ARMS.find((arm) => arm.id === id)?.name;
}
