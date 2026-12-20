import { Vector3 } from 'three';
import type { Nebula } from './catalogue';
import { anchor } from './fieldStars';
import type { Grid } from './volume';

/**
 * Where the ultraviolet that lights each nebula comes from. Carina's shell is lit by HD 92206 in
 * NGC 3324 and the Lagoon's Hourglass by Herschel 36: both are the named references placed first
 * in fieldStars. SN 1987A's ring was lit by the explosion at its centre. The Pillars' cluster,
 * NGC 6611, lies far beyond the frame, so only its direction counts (PILLARS); HH 47 shines by
 * its own shocks, not by starlight.
 */
export function lightSource(id: Nebula['id']): Vector3 {
  if (id === 'carina' || id === 'lagoon') return new Vector3(...anchor(id));
  return new Vector3();
}

/** Towards NGC 6611 from the Pillars, which point up and right at it (alignPillars). */
const PILLARS = new Vector3(0.62, 0.79, 0.12).normalize();

/**
 * GLSL: `reach(p)`, how much of the stars' light is left after spreading out over the distance
 * (1 at the source, falling as 1/r²; the Pillars' cluster is too far for it to change across
 * them). Needs `uniform vec3 source` and the nebula's id defined.
 */
export const lightChunk = `
float reach(vec3 p){
  #ifdef PILLARS
    return 1.;
  #else
    vec3 d=source-p;
    return 1./(1.+4.*dot(d,d));
  #endif
}`;

/** Taps towards the stars, in voxels, and the length of path each one stands for. */
const TAPS = [1.5, 4, 9, 20],
  LENGTHS = [1.5, 2.5, 5, 11];
/** The longest column the bytes hold: every tap in the densest gas. */
export const MOST_COLUMN = 20;

/** The grid's alpha at a point given in voxels: trilinear, clamped at the edges, as WebGL samples. */
function sampler({ data, size }: Grid) {
  const plane = size * size;
  const clamp = (v: number) => Math.max(0, Math.min(size - 1, v - 0.5));
  return (x: number, y: number, z: number) => {
    const cx = clamp(x),
      cy = clamp(y),
      cz = clamp(z);
    const x0 = Math.min(size - 2, Math.floor(cx)),
      y0 = Math.min(size - 2, Math.floor(cy)),
      z0 = Math.min(size - 2, Math.floor(cz));
    const fx = cx - x0,
      fy = cy - y0,
      fz = cz - z0;
    // Alpha is every fourth byte; a step along x is 4 bytes, along y a row, along z a plane.
    const a = (x0 + y0 * size + z0 * plane) * 4 + 3,
      dy = size * 4,
      dz = plane * 4;
    const at = (i: number) => Number(data[i]);
    const front =
      (1 - fy) * ((1 - fx) * at(a) + fx * at(a + 4)) +
      fy * ((1 - fx) * at(a + dy) + fx * at(a + dy + 4));
    const back =
      (1 - fy) * ((1 - fx) * at(a + dz) + fx * at(a + dz + 4)) +
      fy * ((1 - fx) * at(a + dz + dy) + fx * at(a + dz + dy + 4));
    return ((1 - fz) * front + fz * back) / 255;
  };
}

/**
 * Store in each voxel how much gas lies between it and the stars, so the march reads it from the
 * one texel it already reads for the gas, rather than four more at every step. Nothing moves, so
 * this is done once, in plain arithmetic (a phone's CPU does it as the nebula opens). Red is the
 * dust, the density summed along the way (it dims the starlight); green the recombinations, the
 * density squared (they use up the ultraviolet). Both are kept as square roots of their share of
 * MOST_COLUMN, so the thin columns at an ionisation front keep their precision. The density is
 * the grid's alpha squared, as in the march.
 */
export function shade(box: Grid, id: Nebula['id']): void {
  const { data, size, lo, hi } = box;
  // Voxels per unit along each axis, and the length of a voxel's longest side.
  const sx = size / (hi[0] - lo[0]),
    sy = size / (hi[1] - lo[1]),
    sz = size / (hi[2] - lo[2]);
  const voxel = size / Math.min(sx, sy, sz) / size;
  const alpha = sampler(box);
  const source = lightSource(id);
  const fixed = id === 'pillars';
  const encode = (column: number) => Math.round(255 * Math.sqrt(column / MOST_COLUMN));
  let cell = 0;
  for (let z = 0.5; z < size; z++)
    for (let y = 0.5; y < size; y++)
      for (let x = 0.5; x < size; x++, cell++) {
        // Towards the stars in units, not voxels, as the march measures it.
        let dx = PILLARS.x,
          dy = PILLARS.y,
          dz = PILLARS.z;
        if (!fixed) {
          dx = source.x - lo[0] - x / sx;
          dy = source.y - lo[1] - y / sy;
          dz = source.z - lo[2] - z / sz;
          const length = Math.max(0.02, Math.hypot(dx, dy, dz));
          dx /= length;
          dy /= length;
          dz /= length;
        }
        let dust = 0,
          recombining = 0;
        for (let i = 0; i < TAPS.length; i++) {
          const reach = Number(TAPS[i]) * voxel,
            length = Number(LENGTHS[i]);
          const density = alpha(x + dx * reach * sx, y + dy * reach * sy, z + dz * reach * sz) ** 2;
          dust += density * length;
          recombining += density * density * length;
        }
        data[cell * 4] = encode(dust);
        data[cell * 4 + 1] = encode(recombining);
      }
}
