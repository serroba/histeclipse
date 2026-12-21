import { Euler, Matrix4, Vector3 } from 'three';
import { retryingFetch } from '../../util/fetchJson';

export const COUNT = 180224;
export const FRAMES = 17;
const sizes = [10, 7];
const stride = COUNT * 4;

// The generator stores three signed one-byte displacements and a density
// class per particle, grouped by field. Unpack only once, before GPU upload.
function restore(data: DataView, step: number, bytes: Uint8Array) {
  const fields = new DataView(bytes.buffer, bytes.byteOffset, stride);
  for (let i = 0; i < COUNT; i++) {
    const offset = step * stride + 4 * i;
    const previous = data.getUint32(offset - stride, true);
    const x = (previous + fields.getInt8(i)) & 1023;
    const y = ((previous >>> 10) + fields.getInt8(COUNT + i)) & 1023;
    const z = ((previous >>> 20) + fields.getInt8(2 * COUNT + i)) & 1023;
    const level = fields.getUint8(3 * COUNT + i);
    data.setUint32(offset, x | (y << 10) | (z << 20) | (level << 30), true);
  }
}

export function tracks(files: readonly Uint8Array[]): DataView {
  const data = new DataView(new ArrayBuffer(stride * FRAMES));
  let step = 0;
  for (const [part, count] of sizes.entries()) {
    const file = files[part];
    if (
      file?.byteLength !== stride * count + 64 ||
      new TextDecoder().decode(file.subarray(0, 8)) !== 'HISTVOL2' ||
      file[63] !== part
    )
      throw new Error('Invalid cosmic web volume');
    for (let i = 0; i < count; i++, step++) {
      const block = file.subarray(64 + i * stride, 64 + (i + 1) * stride);
      if (step === 0) new Uint8Array(data.buffer).set(block);
      else restore(data, step, block);
    }
  }
  return data;
}

export async function loadVolume(): Promise<DataView> {
  const get = retryingFetch(fetch);
  const files = await Promise.all(
    sizes.map(async (_, part) => {
      const response = await get(
        import.meta.env.BASE_URL + 'textures/web-volume-v2-' + String(part) + '.bin',
      );
      if (!response.ok || !response.body) throw new Error('Cosmic web volume unavailable');
      const inflated = response.body.pipeThrough(new DecompressionStream('deflate'));
      return new Uint8Array(await new Response(inflated).arrayBuffer());
    }),
  );
  return tracks(files);
}

// All 17 snapshots of the same 128-step integration as the projected slice.
export function interval(scale: number): { step: number; fraction: number } {
  const t = Math.max(0, Math.min(FRAMES - 1, 8 * Math.log10(scale * 100)));
  const step = Math.min(FRAMES - 2, Math.floor(t));
  return { step, fraction: t - step };
}

function coord(a: number, b: number, f: number) {
  const delta = ((b - a + 512) & 1023) - 512;
  return (((a & 1023) + 0.5 + delta * f + 1024) % 1024) / 1024 - 0.5;
}

/** Match the vertex shader including the original slice's row and column order. */
export function position(
  data: DataView,
  step: number,
  fraction: number,
  id: number,
  point: Vector3,
): Vector3 {
  const offset = 4 * (step * COUNT + id);
  const a = data.getUint32(offset, true);
  const b = data.getUint32(offset + COUNT * 4, true);
  return point.set(
    coord(a, b, fraction),
    -coord(a >>> 10, b >>> 10, fraction),
    coord(a >>> 20, b >>> 20, fraction),
  );
}

export interface Pose {
  yaw: number;
  pitch: number;
  zoom: number;
  target: number | null;
  locked: number | null;
}

export function home(): Pose {
  return { yaw: 0, pitch: 0, zoom: 1, target: null, locked: null };
}

export interface Frame {
  step: number;
  fraction: number;
  pivot: Vector3;
  rotation: Matrix4;
  width: number;
}

// The screen is one longest side across. Focus follows the same particle
// through time. Keep an interior margin so orbiting never hits the sample edge.
export function frameAt(
  data: DataView,
  scale: number,
  pose: Pose,
  width: number,
  amount: number,
): Frame {
  const { step, fraction } = interval(scale);
  const pivot = new Vector3();
  if (pose.target !== null)
    position(data, step, fraction, pose.target, pivot).multiplyScalar(amount);
  const rotation = new Matrix4().makeRotationFromEuler(new Euler(pose.pitch, pose.yaw, 0, 'YXZ'));
  return { step, fraction, pivot, rotation, width };
}

/** Pick the closest visible particle to a screen point, in units of the long side.
 * Only the picking pass runs on the CPU. Rendering interpolates all tracks on the GPU. */
export function pick(data: DataView, frame: Frame, x: number, y: number): number | null {
  const { step, fraction, pivot, rotation, width } = frame;
  const p = new Vector3();
  let best = 0.022 ** 2;
  let id: number | null = null;
  for (let i = 0; i < COUNT; i++) {
    position(data, step, fraction, i, p);
    if (p.lengthSq() > 0.3 ** 2) continue;
    p.sub(pivot).applyMatrix4(rotation);
    const z = 1 - (p.z * width) / 1.65;
    if (Math.abs(p.z) > 0.13 || z < 0.35) continue;
    // Prefer a dense knot to a chance foreground speck within a few pixels.
    const gap = ((p.x * width) / z - x) ** 2 + ((p.y * width) / z - y) ** 2;
    if (gap >= best) continue;
    const first = data.getUint8(4 * (step * COUNT + i) + 3) >>> 6;
    const next = data.getUint8(4 * ((step + 1) * COUNT + i) + 3) >>> 6;
    const density = first + (next - first) * fraction;
    const d = gap + (0.025 * p.z) ** 2 + (0.002 * (3 - density)) ** 2;
    if (d < best) {
      id = i;
      best = d;
    }
  }
  return id;
}
