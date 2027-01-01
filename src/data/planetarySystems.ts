import raw from './exoplanets.json?raw';

export interface Planet {
  name: string;
  facility?: string;
  telescope?: string;
  instrument?: string;
  spectral?: string;
  stellarRadius?: number;
  logLuminosity?: number;
  age?: number;
  rotation?: number;
  density?: number;
  insolation?: number;
  inclination?: number;
  duration?: number;
  depth?: number;
  velocity?: number;
  period: number | null;
  axis: number | null;
  ecc: number | null;
  epoch: number | null;
  mass: number | null;
  minimum: boolean;
  radius: number | null;
  temp: number | null;
  stellarMass: number | null;
  stellarTemp: number | null;
  method: string;
  year: string;
  disputed: boolean;
  binary: boolean;
  stars: number;
  solution: number;
  stellar: number | null;
  discovery: number;
}
export interface System {
  hip: number;
  index: number;
  name: string;
  parallax: number;
  planets: Planet[];
  /** × the Sun's, for a star without planets: a rough model from its light (`starSizes.ts`). */
  modelRadius?: number | null;
}
// Generated locally from the frozen snapshot. Shared by the nearby star map and the planetary viewer.
export const { systems } = JSON.parse(raw) as { systems: System[] };

/** Keep the host properties from one solution. Prefer a mass and radius, then the
 * most complete profile. Ties keep the catalogue order and its reference. */
export function hostSolution(system: System): Planet {
  function rank(p: Planet): number {
    const fields = [p.spectral, p.stellarTemp, p.logLuminosity, p.age, p.rotation];
    const known = fields.filter((n) => n !== null && n !== undefined).length;
    return known + (p.stellarMass === null ? 0 : 6) + (p.stellarRadius === undefined ? 0 : 6);
  }
  return system.planets.reduce((a, b) => (rank(a) >= rank(b) ? a : b));
}
