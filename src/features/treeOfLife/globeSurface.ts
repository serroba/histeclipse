import type { Place } from '../../data/lineages';
import type { Project } from './lineageWorld';

const radians = Math.PI / 180;
interface Sphere {
  width: number;
  height: number;
  centre: number;
  pitch: number;
  radius: number;
}

/** Rotate about the east-west axis before clipping the far side. */
export function globeProject({ width, height, centre, pitch, radius }: Sphere): Project {
  const cos = Math.cos(pitch * radians),
    sin = Math.sin(pitch * radians);
  return ({ latitude, longitude }: Place) => {
    const a = (longitude - centre) * radians;
    const p = latitude * radians;
    const north = Math.sin(p),
      parallel = Math.cos(p),
      forward = parallel * Math.cos(a);
    if (forward * cos + north * sin < -1e-12) return null;
    return [
      width / 2 + radius * parallel * Math.sin(a),
      height / 2 - radius * (north * cos - forward * sin),
    ];
  };
}

/** Inverse of globeProject at each visible pixel centre, including the polar caps. */
export function paintSphere(source: ImageData, output: ImageData, view: Sphere): void {
  const { width, height } = output;
  const radius = (view.radius * width) / view.width;
  const cos = Math.cos(view.pitch * radians),
    sin = Math.sin(view.pitch * radians);
  const origin = 1.5 + view.centre / 360;
  const pixels = new Uint32Array(source.data.buffer);
  const out = new Uint32Array(output.data.buffer);
  out.fill(0);
  for (let row = 0; row < height; row++) {
    const y = (height / 2 - row - 0.5) / radius;
    if (Math.abs(y) > 1) continue;
    const half = radius * Math.sqrt(1 - y * y);
    const start = Math.max(0, Math.ceil(width / 2 - half - 0.5));
    const end = Math.min(width, Math.floor(width / 2 + half + 0.5));
    for (let i = start; i < end; i++) {
      const x = (i + 0.5 - width / 2) / radius;
      const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
      const latitude = Math.asin(Math.max(-1, Math.min(1, y * cos + z * sin)));
      const longitude = Math.atan2(x, z * cos - y * sin);
      const u = Math.floor((origin + longitude / (2 * Math.PI)) * source.width) % source.width;
      const v = Math.round((0.5 - latitude / Math.PI) * (source.height - 1));
      out[row * width + i] = pixels[v * source.width + u] ?? 0;
    }
  }
}
