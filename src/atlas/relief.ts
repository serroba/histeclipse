/**
 * The elevation map at `url` as a coloured picture: sea floor in blues, deeper darker; land in
 * greens and browns, higher lighter. Bytes below 128 are sea, as the pipeline packs them.
 */
export async function paint(
  url: string,
  width: number,
  height: number,
): Promise<HTMLCanvasElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const context = out.getContext('2d', { willReadFrequently: true });
  if (context === null) throw new Error('No map canvas');
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height);
  const bytes = pixels.data;
  for (let at = 0; at < bytes.length; at += 4) {
    const level = bytes[at] ?? 0;
    if (level < 128) {
      const deep = level / 127;
      bytes[at] = 8 + 14 * deep;
      bytes[at + 1] = 18 + 34 * deep;
      bytes[at + 2] = 40 + 60 * deep;
    } else {
      const high = (level - 128) / 127;
      bytes[at] = 62 + 120 * high;
      bytes[at + 1] = 84 + 80 * high;
      bytes[at + 2] = 52 + 60 * high;
    }
    bytes[at + 3] = 255;
  }
  context.putImageData(pixels, 0, 0);
  return out;
}
