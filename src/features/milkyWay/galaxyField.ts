import { LY_PER_KPC } from '../../astro/milkyWay';
import { comovingDistance } from '../../astro/expansion';
import type { DeepContext, GalaxyContext } from '../../data/survey';
import { equatorial } from '../../globe/galaxyProjection';

/** Sampled galaxies, packed once for the GPU: equatorial positions in millions of
 * light-years from Earth (x, y, z for each), and each one's distance, which sets when it
 * fades in. A brighter patch means more sampled objects there, not a measured density. */
export interface Cloud {
  readonly positions: Float32Array;
  readonly distances: Float32Array;
}

type Row = readonly [number, number, number];

function pack(rows: readonly Row[], distanceOf: (value: number) => number): Cloud {
  const positions = new Float32Array(rows.length * 3);
  const distances = new Float32Array(rows.length);
  rows.forEach(([ra, dec, value], index) => {
    const distance = distanceOf(value);
    const { x, y, z } = equatorial(ra, dec, distance);
    positions.set([x, y, z], index * 3);
    distances[index] = distance;
  });
  return { positions, distances };
}

const fromRedshift = (z: number) => 1000 * comovingDistance(z);
const fromMpc = (mpc: number) => (mpc * LY_PER_KPC) / 1000;

function join(a: Cloud, b: Cloud): Cloud {
  const positions = new Float32Array(a.positions.length + b.positions.length);
  positions.set(a.positions);
  positions.set(b.positions, a.positions.length);
  const distances = new Float32Array(a.distances.length + b.distances.length);
  distances.set(a.distances);
  distances.set(b.distances, a.distances.length);
  return { positions, distances };
}

/** DESI's galaxies by redshift and HECATE's nearby ones by catalogue distance. */
export function fieldCloud(data: GalaxyContext): Cloud {
  return join(pack(data.rows, fromRedshift), pack(data.local.rows, fromMpc));
}

/** DESI's luminous red galaxies and quasars, by redshift. */
export function deepClouds(data: DeepContext): { red: Cloud; quasars: Cloud } {
  return { red: pack(data.rows, fromRedshift), quasars: pack(data.quasars.rows, fromRedshift) };
}
