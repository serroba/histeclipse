/**
 * A snowball's ice as the vignettes paint it (#1567): pressure ridges and broad swells lit by a
 * low sun, bright on the crests, blue in the troughs, and, late in a glaciation, dust darkening
 * the tropics, where models gather it (Abbot & Pierrehumbert 2010; Hoffman 2016). Drawn from
 * one small tileable noise texture, so it costs a few lookups and no new pass. Shared by deep
 * time's sketch and a glaciation's clock, so the ice looks the same in both. An illustration.
 *
 * Bare ice across the inner tropics, about 12% of the surface, is Hoffman et al.'s (2017).
 */

import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RGFormat,
  RepeatWrapping,
  UnsignedByteType,
} from 'three';

/**
 * The noise's grid, texels: twice as wide as tall, like the globe's texture layout and deep
 * time's sketch, whose texture carries it in green (#1567) since the Earth shader has no sampler
 * to spare.
 */
export const ICE_NOISE_GRID = { columns: 512, rows: 256 } as const;

/** A hash of a lattice point, 0–1, the same for the same point. */
function hash(x: number, y: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43_758.5453;
  return h - Math.floor(h);
}

/** Smooth value noise, `cells` lattice cells down and twice that across, wrapping. */
function valueNoise(x: number, y: number, cells: number, columns: number, rows: number): number {
  const across = cells * 2;
  const fx = (x / columns) * across;
  const fy = (y / rows) * cells;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const at = (i: number, j: number) => hash(i % across, j % cells);
  const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
  const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
  return top + (bottom - top) * sy;
}

/**
 * Fractal value noise on a grid that tiles both ways: each octave's lattice divides the sides,
 * so the edges meet. Bytes, stretched to the full range.
 */
export function iceNoise(
  columns: number = ICE_NOISE_GRID.columns,
  rows: number = ICE_NOISE_GRID.rows,
): Uint8Array {
  const raw = new Float64Array(columns * rows);
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      let sum = 0;
      let weight = 0.5;
      for (const cells of [2, 4, 8, 16, 32]) {
        sum += valueNoise(x, y, cells, columns, rows) * weight;
        weight *= 0.55;
      }
      raw[y * columns + x] = sum;
    }
  }
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  for (const value of raw) {
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  return Uint8Array.from(raw, (value) => Math.round((255 * (value - low)) / (high - low)));
}

/** Two byte fields as one red–green texture's bytes. */
export function redGreen(red: Uint8Array, green: Uint8Array): Uint8Array {
  const both = new Uint8Array(red.length * 2);
  red.forEach((value, i) => {
    both[i * 2] = value;
    both[i * 2 + 1] = green[i] ?? 0;
  });
  return both;
}

/** A red–green texture of the noise's grid, wrapping both ways, mipmapped. */
export function iceGridTexture(bytes: Uint8Array): DataTexture {
  const texture = new DataTexture(
    bytes,
    ICE_NOISE_GRID.columns,
    ICE_NOISE_GRID.rows,
    RGFormat,
    UnsignedByteType,
  );
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

let made: DataTexture | null = null;

/** The noise alone, in green, for a glaciation's clock; made once and shared. */
export function iceDetailTexture(): DataTexture {
  made ??= iceGridTexture(
    redGreen(new Uint8Array(ICE_NOISE_GRID.columns * ICE_NOISE_GRID.rows), iceNoise()),
  );
  return made;
}

/**
 * `iceSurface(detail, uv)`: the ice's colour at a point in the globe's texture layout, linear,
 * from a texture with the noise in green. Needs `srgb` defined before it.
 */
export const ICE_SURFACE = /* glsl */ `
  uniform float iceDust;

  // Each octave a whole number of times around, so the ice meets itself at the date line.
  float iceSwell(sampler2D detail, vec2 p) { return texture2D(detail, p * 3.0).g; }
  float iceRidges(sampler2D detail, vec2 p) { return texture2D(detail, p * 9.0 + 0.37).g; }

  vec2 iceHash(vec2 cell) {
    return fract(sin(vec2(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)))) * 43758.5453);
  }

  // Distance to the nearest edge between cells of a jittered grid, wrapping every period cells
  // east–west (Quilez's two-pass method): a network of cracks between plates of ice.
  float iceCrackDistance(vec2 q, float period) {
    vec2 cell = floor(q);
    vec2 f = q - cell;
    vec2 nearest = vec2(8.0);
    for (int j = -1; j <= 1; j++)
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 r = g + iceHash(vec2(mod(cell.x + g.x, period), cell.y + g.y)) - f;
        if (dot(r, r) < dot(nearest, nearest)) nearest = r;
      }
    float edge = 8.0;
    for (int j = -2; j <= 2; j++)
      for (int i = -2; i <= 2; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 r = g + iceHash(vec2(mod(cell.x + g.x, period), cell.y + g.y)) - f;
        vec2 apart = r - nearest;
        if (dot(apart, apart) > 0.00001) edge = min(edge, dot(0.5 * (nearest + r), normalize(apart)));
      }
    return edge;
  }

  // How much of a crack, and of its lit rim, lies at q: a line about a pixel wide at any zoom.
  vec2 iceCrack(vec2 q, float period) {
    float near = iceCrackDistance(q, period) / max(length(fwidth(q)), 0.0001);
    return vec2(1.0 - smoothstep(0.3, 1.1, near), smoothstep(0.9, 1.5, near) * (1.0 - smoothstep(1.5, 3.0, near)));
  }

  // Bare marine ice, 0–1: across the inner tropics, where sublimation exceeds snowfall, the
  // snow is gone (about 12% of the surface, as the file's head says); its edge wanders with the noise.
  float iceBare(sampler2D detail, vec2 p) {
    float wander = (texture2D(detail, p * 4.0 + 0.61).g - 0.5) * 8.0;
    return 1.0 - smoothstep(7.0, 11.0, abs(p.y - 0.5) * 180.0 + wander);
  }

  vec3 iceSurface(sampler2D detail, vec2 p) {
    // Broad swells, softly shaded as if by a low sun from the west: pale grey-blue to white.
    float swell = iceSwell(detail, p);
    float fine = texture2D(detail, p * 27.0 + 0.71).g;
    vec2 step = vec2(3.0 / 512.0, 0.0);
    float slope = iceSwell(detail, p + step.xy) - iceSwell(detail, p - step.xy);
    vec3 shadow = srgb(vec3(0.76, 0.83, 0.91));
    vec3 sunlit = srgb(vec3(0.96, 0.97, 0.99));
    vec3 ice = mix(shadow, sunlit, smoothstep(0.1, 0.9, swell + 0.2 * fine - 3.0 * slope));
    // Cracks between plates of ice, warped so no two run straight, broken where the noise is
    // low, each with a bright rim where the plates pushed up a ridge.
    vec2 warp = vec2(texture2D(detail, p * 6.0).g, texture2D(detail, p * 6.0 + 0.5).g) - 0.5;
    float shown = smoothstep(0.3, 0.6, texture2D(detail, p * 4.0 + 0.27).g);
    vec2 broad = iceCrack(vec2(p.x * 20.0, p.y * 10.0) + warp * 1.6, 20.0) * shown;
    vec2 narrow = iceCrack(vec2(p.x * 64.0, p.y * 32.0) + warp * 4.0 + 0.5, 64.0) * (1.0 - shown);
    ice = mix(ice, sunlit * 1.06, 0.55 * broad.y);
    ice = mix(ice, srgb(vec3(0.56, 0.65, 0.78)), 0.45 * broad.x + 0.18 * narrow.x);
    // Bare ice is bluer and a little darker than snow.
    ice = mix(ice, ice * vec3(0.8, 0.9, 1.0), 0.55 * iceBare(detail, p));
    // Late in a glaciation, dust gathers where the ice sublimates, in the tropics, in patches.
    float latitude = abs(p.y - 0.5) * 180.0;
    float tropics = 1.0 - smoothstep(10.0, 30.0, latitude);
    float patches = smoothstep(0.45, 0.85, texture2D(detail, p * 5.0 + 0.13).g);
    return mix(ice, srgb(vec3(0.62, 0.55, 0.46)), iceDust * tropics * 0.45 * patches);
  }
`;
