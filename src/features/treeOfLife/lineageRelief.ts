/** PALEOMAP encodes sea depths in 0–127 and land elevations in 128–255. */
const stops = [
  [0, 4, 13, 35],
  [45, 8, 27, 55],
  [78, 16, 49, 83],
  [103, 23, 73, 107],
  [120, 37, 105, 131],
  [127, 78, 151, 164],
  [128, 103, 151, 114],
  [134, 86, 135, 94],
  [146, 125, 153, 100],
  [162, 175, 160, 114],
  [190, 158, 127, 99],
  [217, 198, 179, 156],
  [255, 241, 237, 225],
] as const;
const palette = new Uint8ClampedArray(256 * 3);
for (let i = 1; i < stops.length; i++) {
  const a = stops[i - 1],
    b = stops[i];
  if (!a || !b) continue;
  for (let h = a[0]; h <= b[0]; h++) {
    const t = (h - a[0]) / (b[0] - a[0]);
    for (const channel of [1, 2, 3] as const)
      palette[h * 3 + channel - 1] = a[channel] * (1 - t) + b[channel] * t;
  }
}

/** Northwest light. Retain the original elevations while shading each row. */
export function shadeRow(
  levels: Uint8Array,
  rgba: Uint8ClampedArray,
  width: number,
  y: number,
): void {
  const start = y * width;
  for (let x = 0; x < width; x++) {
    const i = start + x;
    const h = levels[i] ?? 0;
    const west = x === 0 ? h : (levels[i - 1] ?? h);
    const east = x === width - 1 ? h : (levels[i + 1] ?? h);
    const slope = east - west + (levels[i + width] ?? h) - (levels[i - width] ?? h);
    const light = 1 + Math.max(-0.32, Math.min(0.32, slope * (h < 128 ? 0.011 : 0.021)));
    rgba[4 * i] = (palette[h * 3] ?? 0) * light;
    rgba[4 * i + 1] = (palette[h * 3 + 1] ?? 0) * light;
    rgba[4 * i + 2] = (palette[h * 3 + 2] ?? 0) * light;
  }
}

async function relief(url: string, active: () => boolean): Promise<HTMLCanvasElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  const width = (canvas.width = image.naturalWidth);
  const height = (canvas.height = image.naturalHeight);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || !active()) throw new Error('Relief unavailable');
  ctx.drawImage(image, 0, 0);
  const frame = ctx.getImageData(0, 0, width, height);
  const levels = new Uint8Array(width * height);
  for (let i = 0; i < levels.length; i++) levels[i] = frame.data[i * 4] ?? 0;
  let start = performance.now();
  for (let y = 0; y < height; y++) {
    shadeRow(levels, frame.data, width, y);
    if (y % 32 === 0 && performance.now() - start > 5) {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 0);
      });
      if (!active()) throw new Error('Relief superseded');
      start = performance.now();
    }
  }
  ctx.putImageData(frame, 0, 0);
  return canvas;
}

/** At most three native grids (about 19 MiB) per sheet, including pending work. */
export function reliefCache(): (url: string) => Promise<HTMLCanvasElement> {
  const cache = new Map<string, Promise<HTMLCanvasElement>>();
  return (url) => {
    let item = cache.get(url);
    if (item) cache.delete(url);
    else {
      item = relief(url, () => cache.get(url) === item);
      item.catch(() => {
        if (cache.get(url) === item) cache.delete(url);
      });
    }
    cache.set(url, item);
    const oldest = cache.keys().next();
    if (cache.size > 3 && oldest.done !== true) cache.delete(oldest.value);
    return item;
  };
}
