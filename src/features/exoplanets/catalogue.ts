import bibliography from '../../sources/exoplanetReferences.json?raw';
import raw from '../../data/exoplanets.json?raw';
import { eccentricAnomaly } from '../../astro/moonOrbits';

export interface Planet {
  name: string;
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
}
// Generated locally from the frozen snapshot. Only loaded with the explorer.
export const { systems } = JSON.parse(raw) as { systems: System[] };
export const references = JSON.parse(bibliography) as [string, string][];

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

export function matching(query: string): System[] {
  const normal = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');
  const key = normal(query);
  return systems.filter((system) =>
    [label(system), ...system.planets.map((p) => p.name)].some((value) =>
      normal(value).includes(key),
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

/** A compact scale for the overview. Keep each ellipse's eccentricity, including the focus. */
export function paths(system: System, linear: boolean): Path[] {
  const radii = system.planets.map(axis);
  const largest = Math.max(0, ...radii.map((a) => a ?? 0));
  const sorted = system.planets
    .slice()
    .sort((a, b) => (a.period ?? Infinity) - (b.period ?? Infinity));
  return system.planets.map((planet, index) => {
    const a = radii[index];
    const radius =
      a !== null && a !== undefined ? a / largest : (sorted.indexOf(planet) + 1) / sorted.length;
    const size = linear ? radius : Math.pow(radius, 0.32);
    return { planet, size, angle: index * 2.399963, phase: index * 1.7 };
  });
}

export interface Path {
  planet: Planet;
  size: number;
  angle: number;
  phase: number;
}
export function position(path: Path, jd: number): [number, number, number] {
  const { planet: p, size, angle, phase } = path;
  const e = p.ecc ?? 0;
  const mean =
    p.period !== null
      ? 2 * Math.PI * ((jd - (p.epoch ?? 2451545)) / p.period) + (p.epoch === null ? phase : 0)
      : phase;
  const E = eccentricAnomaly(mean, e);
  const x = size * (Math.cos(E) - e),
    z = -size * Math.sqrt(1 - e * e) * Math.sin(E);
  return [x * Math.cos(angle) - z * Math.sin(angle), 0, x * Math.sin(angle) + z * Math.cos(angle)];
}
