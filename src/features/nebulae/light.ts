import type { Nebula } from './catalogue';
import { anchor } from './fieldStars';
import type { Grid } from './volume';

type Triple = [number, number, number];

/**
 * Where the ultraviolet that lights each nebula comes from, for those whose source is bundled with
 * the code. Carina's shell is lit by HD 92206 in NGC 3324 and the Lagoon's Hourglass by
 * Herschel 36: both are the named references placed first in fieldStars. SN 1987A's ring was lit
 * by the explosion at its centre, and HH 47 shines by its own shocks, not by starlight. The
 * Pillars' cluster, NGC 6611, is placed from the stars' own data when the Pillars open
 * (`cluster.ts`).
 */
export function lightSource(id: Exclude<Nebula['id'], 'pillars'>): Triple {
  if (id === 'carina' || id === 'lagoon') return anchor(id);
  return [0, 0, 0];
}

/**
 * GLSL: `reach(p)`, how much of the stars' light is left after spreading out over the distance,
 * falling as 1/r². Near a star it is 1 at the source; the Pillars' cluster stands well beyond
 * them, so there it is 1 at the model's centre, where the ultraviolet's strength (`UV`) was set,
 * more on the side towards the stars and less away from them. Needs `uniform vec3 source` and
 * the nebula's id defined.
 */
export const lightChunk = `
float reach(vec3 p){
  vec3 d=source-p;
  #ifdef PILLARS
    return dot(source,source)/max(dot(d,d),.01);
  #else
    return 1./(1.+4.*dot(d,d));
  #endif
}`;

/** Taps towards the stars, in voxels, and the length of path each one stands for. */
const TAPS = [1.5, 4, 9, 20],
  LENGTHS = [1.5, 2.5, 5, 11];
/** The longest column the bytes hold: every tap in the densest gas. */
export const MOST_COLUMN = 20;

/**
 * Store in each voxel how much gas lies between it and the stars, so the march reads it from the
 * one texel it already reads for the gas, rather than four more at every step. Nothing moves, so
 * this is done once, in plain arithmetic (a phone's CPU does it as the nebula opens). Red is the
 * dust, the density summed along the way (it dims the starlight); green the recombinations, the
 * density squared (they use up the ultraviolet). Both are kept as square roots of their share of
 * MOST_COLUMN, so the thin columns at an ionisation front keep their precision. The density is
 * the grid's alpha squared, as in the march. ``source`` is where the stars are, in the model's
 * units.
 */
export function shade(box: Grid, source: Triple): void {
  const { data, size, lo, hi } = box;
  const cells = size * size * size;
  // The density at each voxel, read at the nearest voxel to each tap: the march samples these
  // columns between voxels anyway, and a voxel is finer than the gas's own blur.
  const density = new Float32Array(cells);
  for (let i = 0; i < cells; i++) density[i] = (Number(data[i * 4 + 3]) / 255) ** 2;
  // Voxels per unit along each axis, and the length of a voxel's longest side.
  const sx = size / (hi[0] - lo[0]),
    sy = size / (hi[1] - lo[1]),
    sz = size / (hi[2] - lo[2]);
  const voxel = 1 / Math.min(sx, sy, sz);
  const last = size - 1;
  const index = (v: number) => Math.max(0, Math.min(last, Math.floor(v)));
  const [sourceX, sourceY, sourceZ] = source;
  const encode = (column: number) => Math.round(255 * Math.sqrt(column / MOST_COLUMN));
  let cell = 0;
  for (let z = 0.5; z < size; z++)
    for (let y = 0.5; y < size; y++)
      for (let x = 0.5; x < size; x++, cell++) {
        // Towards the stars in units, not voxels, as the march measures it.
        let dx = sourceX - lo[0] - x / sx,
          dy = sourceY - lo[1] - y / sy,
          dz = sourceZ - lo[2] - z / sz;
        const length = Math.max(0.02, Math.hypot(dx, dy, dz));
        dx /= length;
        dy /= length;
        dz /= length;
        let dust = 0,
          recombining = 0;
        for (let i = 0; i < TAPS.length; i++) {
          const reach = Number(TAPS[i]) * voxel,
            length = Number(LENGTHS[i]);
          const at =
            index(x + dx * reach * sx) +
            index(y + dy * reach * sy) * size +
            index(z + dz * reach * sz) * size * size;
          const rho = Number(density[at]);
          dust += rho * length;
          recombining += rho * rho * length;
        }
        data[cell * 4] = encode(dust);
        data[cell * 4 + 1] = encode(recombining);
      }
}
