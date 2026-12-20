import { LY_PER_KPC } from '../../astro/milkyWay';
import type { GalaxyContext } from '../../data/survey';
import { equatorial } from '../../globe/galaxyProjection';
import type { Cloud } from './galaxyPoints';

/** HECATE's nearby galaxies by catalogue distance, packed once for the GPU. DESI's galaxies come
 * from the sky tiles (`tileField`), not from this sample. */
export function localCloud(data: GalaxyContext): Cloud {
  const rows = data.local.rows;
  const positions = new Float32Array(rows.length * 3);
  const distances = new Float32Array(rows.length);
  rows.forEach(([ra, dec, mpc], index) => {
    const distance = (mpc * LY_PER_KPC) / 1000;
    const { x, y, z } = equatorial(ra, dec, distance);
    positions.set([x, y, z], index * 3);
    distances[index] = distance;
  });
  return { positions, distances, kinds: new Uint8Array(rows.length) };
}
