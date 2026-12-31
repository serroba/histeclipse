import { eccentricAnomaly } from '../../astro/moonOrbits';
import { systems, type Planet, type System } from '../../text/planetarySystems';
export { systems, references, type Planet, type System } from '../../text/planetarySystems';

export type Focus = Planet | 'star' | null;

const aliases = new Map([
  [19793, 'Gaia-7'],
  [103896, 'Gaia-8'],
  [67371, 'Gaia-10'],
  [50503, 'Gaia-11'],
  [72927, 'Gaia-13'],
  [72, 'Gaia-14'],
]);
export function label(system: System): string {
  const alias = aliases.get(system.hip);
  return system.name + ' · HIP ' + String(system.hip) + (alias !== undefined ? ' · ' + alias : '');
}

export function matching(query: string, names?: ReadonlyMap<number, string>): System[] {
  const normal = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');
  const key = normal(query);
  return systems.filter((system) =>
    [names?.get(system.hip) ?? '', label(system), ...system.planets.map((p) => p.name)].some(
      (value) => normal(value).includes(key),
    ),
  );
}

/** Semimajor axis in AU. Never use a single star's mass for a circumbinary orbit. */
export function axis(p: Planet): number | null {
  if (p.name === 'TOI-262 b') return null;
  if (p.axis !== null) return p.axis;
  return p.stellarMass !== null && p.period !== null && !p.binary
    ? Math.cbrt(p.stellarMass * (p.period / 365.25) ** 2)
    : null;
}

/** Whether the overview draws a system's orbits as far apart as they are: a lone one always is. */
export const toScale = ({ planets }: System, linear: boolean): boolean =>
  linear || planets.length === 1;

/** Apply one increasing scale to every distance from the star, including along an orbit. */
export const COMPRESSION = 0.32;

export function paths(system: System, linear: boolean): Path[] {
  const power = toScale(system, linear) ? 1 : COMPRESSION;
  const radii = system.planets.map(axis);
  const largest = Math.max(0, ...radii.map((a) => a ?? 0));
  const sorted = system.planets
    .slice()
    .sort((a, b) => (a.period ?? Infinity) - (b.period ?? Infinity));
  return system.planets.map((planet, index) => {
    const a = radii[index];
    const radius =
      a !== null && a !== undefined ? a / largest : (sorted.indexOf(planet) + 1) / sorted.length;
    const e = planet.ecc ?? 0;
    return {
      planet,
      power,
      size: radius ** power,
      inner: (radius * (1 - e)) ** power,
      outer: (radius * (1 + e)) ** power,
      angle: index * 2.399963,
      phase: index * 1.7,
    };
  });
}

export interface Path {
  planet: Planet;
  power: number;
  size: number;
  inner: number;
  outer: number;
  angle: number;
  phase: number;
}

/** Both the orbit line and the moving planet use this point at eccentric anomaly E. */
export function orbitPoint(path: Path, E: number): [number, number, number] {
  const { planet, size, power, angle } = path;
  const e = planet.ecc ?? 0;
  const cos = Math.cos(E);
  // In units of the semimajor axis the distance is r = 1 - e cos E. Scale the
  // vector by r^power / r. Compressing only the axis can make nested paths cross.
  const scale = size * (1 - e * cos) ** (power - 1);
  const x = scale * (cos - e),
    z = -scale * Math.sqrt(1 - e * e) * Math.sin(E);
  return [x * Math.cos(angle) - z * Math.sin(angle), 0, x * Math.sin(angle) + z * Math.cos(angle)];
}

export function position(path: Path, jd: number): [number, number, number] {
  const { planet: p, phase } = path;
  const mean =
    p.period !== null
      ? 2 * Math.PI * ((jd - (p.epoch ?? 2451545)) / p.period) + (p.epoch === null ? phase : 0)
      : phase;
  return orbitPoint(path, eccentricAnomaly(mean, p.ecc ?? 0));
}
