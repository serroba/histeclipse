/**
 * A map kept as the bytes of an image, read back to colour it and to say its value at a place
 * (#530, #528): row by row from 90°N, each row from 180°W to 180°E.
 */

/** An image's bytes, RGBA. */
export interface Packed {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

/**
 * Where a place's bytes begin in a map of the whole way round between two latitudes, whose image
 * has a cell for each pixel; null off the map.
 */
export function cellOffset(
  { width, height }: Packed,
  { north, south }: { readonly north: number; readonly south: number },
  place: { readonly latitude: number; readonly longitude: number },
): number | null {
  const row = Math.floor(((north - place.latitude) / (north - south)) * height);
  const column = Math.floor(((place.longitude + 180) / 360) * width) % width;
  return row < 0 || row >= height ? null : (row * width + column) * 4;
}

function drawing(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  // Read back once it is drawn: kept in memory, not on the GPU (#1045).
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (context === null) throw new Error('no canvas to read the map on');
  return context;
}

export function packedOf(
  image: CanvasImageSource & { readonly width: number; readonly height: number },
): Packed {
  const { width, height } = image;
  const context = drawing(width, height);
  context.drawImage(image, 0, 0);
  return { width, height, data: context.getImageData(0, 0, width, height).data };
}

/** A map of the same size in the colours given, ready to stretch over Earth's. */
export function colouredCanvas(
  { width, height }: Packed,
  colours: Uint8ClampedArray,
): HTMLCanvasElement {
  const context = drawing(width, height);
  const pixels = context.createImageData(width, height);
  pixels.data.set(colours);
  context.putImageData(pixels, 0, 0);
  return context.canvas;
}
