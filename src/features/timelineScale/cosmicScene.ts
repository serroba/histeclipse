import { retryingFetch } from '../../util/fetchJson';
import type { JourneyMoment } from './journeyTime';
import { smooth } from './pullback';

// scripts/cosmic_web.py writes equal log(a) steps, z=99 to the present.
const N = 192;
const CELLS = N * N;
const LAST = 16;
const PARTICLES = 49152;
const FIRST_SCALE = 0.01;
type Pen = CanvasRenderingContext2D;
type Pixels = Uint8ClampedArray;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function interval(scale: number) {
  const position =
    LAST * Math.min(1, Math.max(0, Math.log(scale / FIRST_SCALE) / Math.log(1 / FIRST_SCALE)));
  const lower = Math.min(LAST - 1, Math.floor(position));
  return { lower, weight: position - lower };
}
export function densityAt(data: Uint8Array, scale: number): Float32Array {
  const { lower, weight } = interval(scale);
  const offset = CELLS * lower;
  const result = new Float32Array(CELLS);
  for (let i = 0; i < CELLS; i++) {
    result[i] = mix(data[offset + i] ?? 0, data[offset + i + CELLS] ?? 0, weight);
  }
  return result;
}

async function web() {
  const response = await retryingFetch(fetch)(
    import.meta.env.BASE_URL + 'textures/web-density-v1.bin',
  );
  if (!response.ok) throw new Error('Density snapshots unavailable');
  const data = new Uint8Array(await response.arrayBuffer());
  const signature = new TextDecoder().decode(data.subarray(0, 8));
  if (signature !== 'HISTWEB1' || data.length !== 64 + (CELLS + PARTICLES * 4) * (LAST + 1))
    throw new Error('Incomplete density snapshots');
  return data.subarray(64);
}

// A crop of Planck's all-sky map, never treated as a 3D simulation seed.
async function planck() {
  const image = new Image();
  image.src = import.meta.env.BASE_URL + 'textures/cmb-planck.webp';
  await image.decode();
  const surface = document.createElement('canvas');
  surface.width = 1024;
  surface.height = 512;
  const ctx = surface.getContext('2d');
  if (!ctx) throw new Error('Map unavailable');
  ctx.drawImage(image, 0, 0, 1024, 512);
  return ctx.getImageData(0, 0, 1024, 512).data;
}

function randomSequence() {
  let seed = 1950;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function sample(data: Float32Array, x: number, y: number) {
  const u = Math.floor(x),
    v = Math.floor(y),
    a = u & 511,
    b = (u + 1) & 511,
    c = (v & 511) * 512,
    d = ((v + 1) & 511) * 512;
  return mix(
    mix(data[c + a] ?? 0, data[c + b] ?? 0, x - u),
    mix(data[d + a] ?? 0, data[d + b] ?? 0, x - u),
    y - v,
  );
}

// A deterministic, multi-scale illustration of plasma. No photograph predates last scattering.
function fluctuations() {
  const random = randomSequence();
  const grid = new Float32Array(512 * 512);
  for (let n = 4, amp = 1; n <= 512; n *= 2, amp *= 0.73) {
    const field = Float32Array.from({ length: n * n }, () => random() * 2 - 1);
    for (let y = 0; y < 512; y++) {
      const v = (y * n) / 512,
        j = Math.floor(v),
        fy = smooth(0, 1, v - j),
        r = j * n,
        s = ((j + 1) % n) * n;
      for (let x = 0; x < 512; x++) {
        const u = (x * n) / 512,
          i = Math.floor(u),
          fx = smooth(0, 1, u - i),
          h = (i + 1) % n;
        const top = mix(field[r + i] ?? 0, field[r + h] ?? 0, fx);
        const bottom = mix(field[s + i] ?? 0, field[s + h] ?? 0, fx);
        grid[y * 512 + x] = (grid[y * 512 + x] ?? 0) + amp * mix(top, bottom, fy);
      }
    }
  }
  return grid;
}

function plasma(t: number, noise: Float32Array) {
  const phase = t * 11 + 18 * (1 - Math.exp(-2 * t));
  const warp = 38 - 19 * smooth(2.4, 4.3, t);
  return (u: number, v: number) => {
    const a = sample(noise, u * 0.8 + phase, v * 0.8 + phase * 0.22),
      b = sample(noise, v * 0.76 - 18, u * 0.74 + phase * 0.6);
    const d = sample(noise, u + warp * b - phase, v + warp * a + 49);
    const m = sample(noise, u * 3.1 + 35 * d + phase, v * 3.1 + 11 * b + phase);
    return (
      0.4 + 0.16 * a + 0.14 * b + 0.2 * d + 0.094 * m + 0.18 * Math.exp(-Math.abs(d + 0.23 * m) * 5)
    );
  };
}

function glow(frame: ImageData, t: number, noise: Float32Array, map: Pixels | undefined) {
  const { width: w, height: h, data } = frame;
  const unit = Math.max(0.74 * w, 1.31 * h);
  const freq = (245 + 965 * Math.exp(-t * 2.05) + 90 * Math.exp(-t * 0.32)) / unit;
  const wash = 1 - smooth(1.8, 3.95, t),
    burst = smooth(0, 0.63, t) * (1 - smooth(0.65, 1.95, t));
  const fade = 1 - smooth(4.05, 6.95, t),
    reveal = map ? smooth(3.45, 4.3, t) : 0;
  const scale = Math.min(1010 / w, 506 / h) / (1 + 0.13 * Math.max(0, t - 3.45));
  const clouds = plasma(t, noise);
  for (let y = 0, k = 0; y < h; y++) {
    const v = (y - 0.51 * h) * freq + 164,
      row = Math.floor(256 + (y - h / 2) * scale) * 1024;
    for (let x = 0; x < w; x++, k += 4) {
      const index = row + Math.floor(512 + (x - w / 2) * scale);
      const ripple = ((map?.[index * 4] ?? 128) - 128) / 255;
      const l = reveal === 1 ? 0 : clouds((x - 0.43 * w) * freq + 82, v);
      const hot = Math.min(1, Math.max(0, mix(l, 0.54 + ripple, reveal) * 1.17 + 0.28 * burst));
      const square = hot * hot;
      data[k] = fade * mix(143 + hot * 238, 56 + square * 466, wash);
      data[k + 1] =
        fade * mix(27 + hot * 210 + square * 123, 83 + hot * 259, wash) * (0.42 + 0.58 * fade);
      data[k + 2] = fade * mix(9 + square * 267, 183 + hot * 165, wash) * (0.18 + 0.82 * fade);
      data[k + 3] = 255;
    }
  }
}

// Light is symbolic. Position it only at concentrations in this slice, keeping
// each point anchored to the same comoving coordinates when scrubbing.
function starlight(ctx: Pen, density: Float32Array, t: number, size: number) {
  const random = randomSequence();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 25000; i++) {
    const x = random() * N,
      y = random() * N,
      lum = random(),
      warm = random();
    const rho = density[Math.floor(x) + N * Math.floor(y)] ?? 0;
    const level = smooth(11.6, 19.6, t);
    const power = smooth(188 - 90 * level, 248 - 55 * level, rho) * smooth(11.55, 12.1, t);
    if (power < 0.03) continue;
    ctx.globalAlpha = power * (0.27 + 0.73 * lum);
    ctx.fillStyle = warm < 0.36 * smooth(13.5, 24, t) ? '#ffcc89' : '#bbdcff';
    const radius = ((0.52 + lum ** 8 * 1.7) * N) / size;
    ctx.fillRect(x, y, radius, radius);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

function knots(ctx: Pen, field: Float32Array, t: number) {
  const dawn = smooth(11.55, 13.7, t);
  for (let i = N; i < CELLS - N; i++) {
    const v = field[i] ?? 0;
    if (
      v < 176 ||
      v <= (field[i - 1] ?? 0) ||
      v < (field[i + 1] ?? 0) ||
      v <= (field[i - N] ?? 0) ||
      v < (field[i + N] ?? 0)
    )
      continue;
    const x = (i % N) + 0.5,
      y = Math.floor(i / N) + 0.5;
    const f = smooth(204 - 23 * dawn, 250 - 24 * dawn, v) * smooth(11.55, 12, t);
    if (f < 0.03) continue;
    const r = (0.7 + 2.1 * f) / (1 + smooth(18, 30, t) * 0.8);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, '#fff');
    glow.addColorStop(0.11, '#dceeff');
    glow.addColorStop(0.3, '#77beff88');
    glow.addColorStop(1, '#567aff00');
    ctx.globalAlpha = f;
    ctx.fillStyle = glow;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 1;
}

// Interpolate along the shorter displacement through the periodic boundary.
function coordinate(a: number, b: number, f: number) {
  const delta = ((b - a + 2048) & 4095) - 2048;
  return (((a + delta * f + 4096) % 4096) * N) / 4096;
}

function particles(ctx: Pen, data: Uint8Array, moment: JourneyMoment, size: number) {
  const { lower, weight } = interval(moment.scale);
  const samples = new DataView(data.buffer, data.byteOffset + CELLS * (LAST + 1));
  const offset = lower * PARTICLES;
  const fade = smooth(6.1, 10, moment.t);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#95ceff';
  const dot = (N / size) * 1.17;
  for (let i = 0; i < PARTICLES; i++) {
    const first = samples.getUint32((offset + i) * 4, true);
    const next = samples.getUint32((offset + i + PARTICLES) * 4, true);
    const opacity = mix(first >>> 24, next >>> 24, weight) * fade;
    if (opacity < 1) continue;
    const x = coordinate(first & 4095, next & 4095, weight);
    const y = coordinate((first >>> 12) & 4095, (next >>> 12) & 4095, weight);
    ctx.globalAlpha = opacity / 565;
    ctx.fillRect(x, y, dot, dot);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

function paintWeb(
  ctx: Pen,
  tile: Pen,
  data: Uint8Array,
  moment: JourneyMoment,
  pointScale?: number,
) {
  const { t, scale } = moment;
  const field = densityAt(data, scale);
  const image = tile.createImageData(N, N);
  const late = smooth(11, 21, t);
  for (let i = 0; i < CELLS; i++) {
    const f = Math.max(0, ((field[i] ?? 0) - 66) / 176);
    const glow = f * f;
    image.data[i * 4] = 4 + glow * (91 - 50 * late) + 90 * glow ** 3;
    image.data[i * 4 + 1] = 7 + glow * (70 + 30 * late) + 68 * glow ** 3;
    image.data[i * 4 + 2] = 18 + glow * (163 + 28 * late);
    image.data[i * 4 + 3] = 255;
  }
  tile.putImageData(image, 0, 0);
  const { width, height } = ctx.canvas;
  const size = Math.max(width, height) * moment.boxWidth;
  ctx.save();
  ctx.translate((width - size) / 2, (height - size) / 2);
  ctx.scale(size / N, size / N);
  ctx.globalAlpha = smooth(5.05, 6.95, t);
  ctx.drawImage(tile.canvas, 0, 0);
  particles(ctx, data, moment, pointScale ?? size);
  if (t >= 11.55) {
    starlight(ctx, field, t, pointScale ?? size);
    knots(ctx, field, t);
  }
  ctx.restore();
}

// At the present only the camera moves. Rasterize all of the final slice
// once, including the regions outside the initial crop. Its points then
// shrink with their filaments instead of piling up into a bright disc.
function presentSlice(pen: Pen, data: Uint8Array, moment: JourneyMoment, longSide: number) {
  const full = document.createElement('canvas');
  full.width = full.height = 2048;
  const ctx = full.getContext('2d');
  if (!ctx) return null;
  // Preserve the particle widths from the four-screen-wide crop at arrival.
  paintWeb(ctx, pen, data, { ...moment, boxWidth: 1 }, 4 * longSide);
  return full;
}

type Layer = 'unavailable' | 'loading' | 'web' | 'plasma' | 'planck';
export function scene(
  canvas: HTMLCanvasElement,
  refresh: () => void,
): (moment: JourneyMoment) => Layer {
  const ctx = canvas.getContext('2d', { alpha: false });
  const tile = document.createElement('canvas');
  tile.width = tile.height = N;
  const pen = tile.getContext('2d');
  const noise = fluctuations();
  let map: Pixels | undefined,
    data: Uint8Array | undefined,
    failed = false;
  void planck().then(
    (value) => {
      map = value;
      refresh();
    },
    () => {
      /* The illustrated glow remains. */
    },
  );
  void web().then(
    (value) => {
      data = value;
      refresh();
    },
    () => {
      failed = true;
      refresh();
    },
  );
  let frame: ImageData | undefined;
  let today: HTMLCanvasElement | null | undefined;
  function drawToday(context: Pen, tilePen: Pen, bytes: Uint8Array, moment: JourneyMoment): Layer {
    const { width, height } = context.canvas;
    const longSide = Math.max(width, height);
    if (today === undefined) today = presentSlice(tilePen, bytes, moment, longSide);
    if (!today) return 'unavailable';
    const size = longSide * moment.boxWidth;
    context.drawImage(today, (width - size) / 2, (height - size) / 2, size, size);
    return 'web';
  }
  return (moment: JourneyMoment) => {
    if (!ctx || !pen) return 'unavailable';
    const d = Math.min(
      1.5,
      (moment.t < 4.3 ? 640 : 1280) / Math.max(1, canvas.clientWidth),
      (moment.t < 4.3 ? 480 : 920) / Math.max(1, canvas.clientHeight),
    );
    const w = Math.max(1, Math.round(canvas.clientWidth * d)),
      h = Math.max(1, Math.round(canvas.clientHeight * d));
    if (!frame || w !== canvas.width || h !== canvas.height) {
      canvas.width = w;
      canvas.height = h;
      frame = ctx.createImageData(w, h);
    }
    const t = moment.t;
    if (t < 6.95) {
      glow(frame, t, noise, map);
      ctx.putImageData(frame, 0, 0);
    } else {
      ctx.fillStyle = '#060a18';
      ctx.fillRect(0, 0, w, h);
    }
    if (t < 5.05) return map && t >= 4 ? 'planck' : 'plasma';
    if (!data) return failed ? 'unavailable' : 'loading';
    if (moment.pullback) return drawToday(ctx, pen, data, moment);
    paintWeb(ctx, pen, data, moment);
    return 'web';
  };
}
