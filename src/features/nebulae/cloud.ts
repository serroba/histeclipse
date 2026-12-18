import type { Nebula } from './catalogue';

// A deterministic, artistic distribution along the line of sight. Colour and
// brightness vary with the published image. Neither measures distance.
export function volume(
  image: ImageData,
  id: Nebula['id'],
): { xyz: Float32Array; rgb: Float32Array } {
  const { width, height, data } = image;
  const xyz = new Float32Array(width * height * 3);
  const rgb = new Float32Array(xyz.length);
  let seed = 125;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const scale = 2 / Math.max(width, height);
  let offset = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pixel = (y * width + x) * 4;
      const red = (data[pixel] ?? 0) / 255;
      const green = (data[pixel + 1] ?? 0) / 255;
      const blue = (data[pixel + 2] ?? 0) / 255;
      const intensity = Math.max(red, green, blue);
      if (intensity < 0.045) continue;
      const u = (x + random() - width / 2) * scale;
      const v = (height / 2 - y - random()) * scale;
      const ripple = Math.sin(u * 7 + Math.cos(v * 4)) * 0.09 + 0.045 * Math.cos(v * 14 - 3 * u);
      const spread = random() + random() + random() - 1.5;
      const z = depth(id, u, v, red - blue, spread) + ripple;
      // Keep bright pinpoints distinct from diffuse material at oblique angles.
      const distance = intensity > 0.92 ? 1.1 * spread : z;
      const edge = Math.min(x, y, width - 1 - x, height - 1 - y);
      const fade = Math.min(1, edge * scale * (5 + ripple * 12));
      xyz.set([u, v, distance], offset);
      rgb.set([red * fade, green * fade, blue * fade], offset);
      offset += 3;
    }
  }
  return { xyz: xyz.subarray(0, offset), rgb: rgb.subarray(0, offset) };
}

function depth(id: Nebula['id'], x: number, y: number, warmth: number, spread: number) {
  if (id === 'pillars') return 0.49 * warmth + 0.12 * Math.sin(13 * x - y * 4) + spread * 0.18;
  const shell = Math.sqrt(Math.max(0, 1 - (x * x + y * y) * 1.6));
  if (id === 'carina') return 0.3 * warmth + Math.sign(spread) * shell * 0.28 + spread * 0.25;
  return 0.32 * warmth - 0.36 * shell + spread * 0.34;
}
