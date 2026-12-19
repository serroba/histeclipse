import {
  BackSide,
  BoxGeometry,
  ClampToEdgeWrapping,
  Data3DTexture,
  LinearFilter,
  Mesh,
  RGBAFormat,
  ShaderMaterial,
  UnsignedByteType,
  Vector3,
  type IUniform,
} from 'three';
import { fragmentShader, palettes, vertexShader } from './gasShader';

type Triple = [number, number, number];

/** A cloud's gas binned into voxels: colour (hue, brightest channel 255) and density, RGBA. */
export interface Grid {
  data: Uint8Array;
  size: number;
  lo: Triple;
  hi: Triple;
}

/** Points brighter than this in any channel are stars, not gas: they stay out of the grid. */
const STAR = 0.5;

function bounds(xyz: Float32Array): { lo: Triple; hi: Triple } {
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < xyz.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const v = Number(xyz[i + k]);
      lo[k] = Math.min(Number(lo[k]), v);
      hi[k] = Math.max(Number(hi[k]), v);
    }
  }
  // Leave room for the blur and the eroded edges to fade out inside the box.
  const pad = (k: number) => Math.max(0.06, 0.08 * (Number(hi[k]) - Number(lo[k])));
  const side = (k: number, sign: number) =>
    sign < 0 ? Number(lo[k]) - pad(k) : Number(hi[k]) + pad(k);
  return {
    lo: [side(0, -1), side(1, -1), side(2, -1)],
    hi: [side(0, 1), side(1, 1), side(2, 1)],
  };
}

/** Average each voxel with its two neighbours along one axis, in place; channels interleaved. */
function blurAxis(values: Float32Array, size: number, channels: number, stride: number) {
  const line = new Float32Array(size * channels);
  const lines = size * size;
  for (let l = 0; l < lines; l++) {
    // Voxel index of this line's first cell: the two axes other than `stride`'s.
    const a = l % size,
      b = Math.floor(l / size);
    const start =
      stride === 1
        ? a * size + b * size * size
        : stride === size
          ? a + b * size * size
          : a + b * size;
    for (let i = 0; i < size; i++) {
      for (let c = 0; c < channels; c++)
        line[i * channels + c] = Number(values[(start + i * stride) * channels + c]);
    }
    for (let i = 0; i < size; i++) {
      for (let c = 0; c < channels; c++) {
        const left = line[Math.max(0, i - 1) * channels + c] ?? 0,
          mid = line[i * channels + c] ?? 0,
          right = line[Math.min(size - 1, i + 1) * channels + c] ?? 0;
        values[(start + i * stride) * channels + c] = 0.25 * left + 0.5 * mid + 0.25 * right;
      }
    }
  }
}

function blur(values: Float32Array, size: number, channels: number, passes: number) {
  for (let p = 0; p < passes; p++)
    for (const stride of [1, size, size * size]) blurAxis(values, size, channels, stride);
}

/** The density a nearly full voxel has: a high quantile, so a few dense knots don't dim the rest. */
function scale(density: Float32Array): number {
  const sample: number[] = [];
  const step = Math.max(1, Math.floor(density.length / 200000));
  for (let i = 0; i < density.length; i += step) {
    const d = Number(density[i]);
    if (d > 0) sample.push(d);
  }
  if (sample.length === 0) return 1;
  sample.sort((x, y) => x - y);
  return sample[Math.floor(0.985 * (sample.length - 1))] ?? 1;
}

/** Grow (`max`) or shrink a voxel mask by one cell along each axis in turn: a cube. */
function morph(mask: Uint8Array, size: number, grow: boolean) {
  const next = new Uint8Array(mask.length);
  for (const stride of [1, size, size * size]) {
    for (let cell = 0; cell < mask.length; cell++) {
      const along = Math.floor(cell / stride) % size;
      const here = Number(mask[cell]);
      const before = along > 0 ? Number(mask[cell - stride]) : grow ? 0 : here;
      const after = along < size - 1 ? Number(mask[cell + stride]) : grow ? 0 : here;
      next[cell] = grow ? Math.max(here, before, after) : Math.min(here, before, after);
    }
    mask.set(next);
  }
}

/**
 * Fill hollows narrower than about twice `radius` cells: grow the gas, then shrink it back
 * (a morphological closing). Sculptures sampled on their surface, like the Pillars, become solid
 * columns of dust; cavities far wider than that, like Gum 31's, stay open.
 */
function solidify(density: Float32Array, size: number, radius: number, level: number) {
  if (radius <= 0) return;
  const mask = Uint8Array.from(density, (d) => (d > level ? 1 : 0));
  for (let i = 0; i < radius; i++) morph(mask, size, true);
  for (let i = 0; i < radius; i++) morph(mask, size, false);
  for (let cell = 0; cell < density.length; cell++)
    if (mask[cell] === 1) density[cell] = Math.max(Number(density[cell]), level * 2.5);
}

/**
 * Bin a cloud's points into a size³ grid by trilinear weights, blur it twice and pack it in bytes.
 * Each point counts by its brightest channel, which is how bright the drawn splat is. `solid`
 * cells is how wide a hollow is filled (solidify).
 */
export function grid(xyz: Float32Array, rgb: Float32Array, size: number, solid = 0): Grid {
  const { lo, hi } = bounds(xyz);
  const span = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]] as const;
  const cells = size ** 3;
  const density = new Float32Array(cells),
    colour = new Float32Array(cells * 3);
  const at = (k: 0 | 1 | 2, v: number) => ((v - lo[k]) / span[k]) * size - 0.5;
  for (let i = 0; i < xyz.length; i += 3) {
    const r = Number(rgb[i]),
      g = Number(rgb[i + 1]),
      b = Number(rgb[i + 2]);
    const weight = Math.max(r, g, b);
    if (weight <= 0 || weight > STAR) continue;
    const x = at(0, Number(xyz[i])),
      y = at(1, Number(xyz[i + 1])),
      z = at(2, Number(xyz[i + 2]));
    const x0 = Math.floor(x),
      y0 = Math.floor(y),
      z0 = Math.floor(z);
    for (let corner = 0; corner < 8; corner++) {
      const cx = x0 + (corner & 1),
        cy = y0 + ((corner >> 1) & 1),
        cz = z0 + ((corner >> 2) & 1);
      if (cx < 0 || cy < 0 || cz < 0 || cx >= size || cy >= size || cz >= size) continue;
      const w = (1 - Math.abs(x - cx)) * (1 - Math.abs(y - cy)) * (1 - Math.abs(z - cz)) * weight;
      const cell = cx + cy * size + cz * size * size;
      density[cell] = Number(density[cell]) + w;
      colour[cell * 3] = Number(colour[cell * 3]) + r * (w / weight);
      colour[cell * 3 + 1] = Number(colour[cell * 3 + 1]) + g * (w / weight);
      colour[cell * 3 + 2] = Number(colour[cell * 3 + 2]) + b * (w / weight);
    }
  }
  blur(density, size, 1, 1);
  // Hollows filled after one blur, so thin shells count as walls, before the second rounds them.
  solidify(density, size, solid, 0.25 * scale(density));
  blur(density, size, 1, 1);
  blur(colour, size, 3, 2);
  const full = scale(density);
  const data = new Uint8Array(cells * 4);
  for (let cell = 0; cell < cells; cell++) {
    const d = Math.min(1, Number(density[cell]) / full);
    const r = Number(colour[cell * 3]),
      g = Number(colour[cell * 3 + 1]),
      b = Number(colour[cell * 3 + 2]);
    const peak = Math.max(r, g, b, 1e-9);
    data[cell * 4] = Math.round((255 * r) / peak);
    data[cell * 4 + 1] = Math.round((255 * g) / peak);
    data[cell * 4 + 2] = Math.round((255 * b) / peak);
    // A gentle curve keeps thin gas visible beside the dense cores.
    data[cell * 4 + 3] = Math.round(255 * Math.sqrt(d));
  }
  return { data, size, lo, hi };
}

export function gridTexture({ data, size }: Grid): Data3DTexture {
  const texture = new Data3DTexture(data, size, size, size);
  texture.format = RGBAFormat;
  texture.type = UnsignedByteType;
  texture.wrapS = texture.wrapT = texture.wrapR = ClampToEdgeWrapping;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

/**
 * How each nebula's gas is drawn, tuned by eye against its picture: its dust's opacity, how bright
 * it shines, how far hollow shells are filled in (grid), the telescope's band, which colours its
 * light, and how quickly recombinations use up its stars' ultraviolet (gasShader).
 */
export const looks = {
  carina: { density: 3, bright: 0.8, solid: 2, palette: 'infrared', uv: 6 },
  pillars: { density: 70, bright: 0.8, solid: 5, palette: 'infrared', uv: 3 },
  lagoon: { density: 5, bright: 0.85, solid: 2, palette: 'visible', uv: 3 },
  hh47: { density: 20, bright: 0.9, solid: 1, palette: 'visible', uv: 0 },
  sn1987a: { density: 20, bright: 0.85, solid: 0, palette: 'infrared', uv: 0.6 },
} as const;

export function gasVolume(
  id: keyof typeof looks,
  box: Grid,
  uniforms: Record<string, IUniform>,
): Mesh<BoxGeometry, ShaderMaterial> {
  const [lx, ly, lz] = box.lo,
    [hx, hy, hz] = box.hi;
  const geometry = new BoxGeometry(hx - lx, hy - ly, hz - lz);
  geometry.translate((hx + lx) / 2, (hy + ly) / 2, (hz + lz) / 2);
  const look = looks[id];
  const material = new ShaderMaterial({
    defines: {
      [id.toUpperCase()]: 1,
      DENSITY: look.density.toFixed(2),
      VOXELS: box.size.toFixed(1),
      BRIGHT: look.bright.toFixed(3),
      UV: look.uv.toFixed(3),
    },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    premultipliedAlpha: true,
    side: BackSide,
    uniforms: {
      ...uniforms,
      lo: { value: new Vector3(lx, ly, lz) },
      hi: { value: new Vector3(hx, hy, hz) },
    },
    vertexShader,
    fragmentShader: fragmentShader(palettes[look.palette]),
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}
