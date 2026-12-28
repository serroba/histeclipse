/**
 * Outlines on the globe packed small (#2081): a ring's first latitude and longitude in hundredths
 * of a degree, then each step on. Unpacked, drawn on a flat map, and asked whether a place is in.
 *
 * Pure, but for the canvas it draws on.
 */

/** Runs of latitudes and longitudes in degrees; in each, the last corner joins the first. */
export type Rings = readonly (readonly number[])[];

export interface Place {
  readonly latitude: number;
  readonly longitude: number;
}

/** Whether `row` is a list of packed rings. Checked by hand: they are thousands of numbers. */
export function arePackedRings(rings: unknown): rings is Rings {
  return (
    Array.isArray(rings) &&
    rings.length > 0 &&
    rings.every(
      (ring: unknown) =>
        Array.isArray(ring) &&
        ring.length >= 6 &&
        ring.length % 2 === 0 &&
        ring.every((part) => Number.isInteger(part) && Math.abs(Number(part)) <= 36000),
    )
  );
}

/** A ring's corners in degrees, from its first one and the steps on, so many to the degree. */
export function finerCorners(ring: readonly number[], perDegree: number): number[] {
  const at: [number, number] = [0, 0];
  return ring.map((step, i) => {
    const side = i % 2 === 0 ? 0 : 1;
    at[side] += step;
    return at[side] / perDegree;
  });
}

/** The same for a ring in hundredths of a degree. */
export const corners = (ring: readonly number[]): number[] => finerCorners(ring, 100);

/** Whether the place is within the rings, and not in a hole of theirs. */
export function within(rings: Rings, { latitude, longitude }: Place): boolean {
  let inside = false;
  for (const ring of rings)
    for (let at = 0, from = ring.length - 2; at < ring.length; from = at, at += 2) {
      const [y1, x1] = [Number(ring[from]), Number(ring[from + 1])];
      const [y2, x2] = [Number(ring[at]), Number(ring[at + 1])];
      const crosses = y1 > latitude !== y2 > latitude;
      if (crosses && longitude < ((x2 - x1) * (latitude - y1)) / (y2 - y1) + x1) inside = !inside;
    }
  return inside;
}

/**
 * Traces the rings on a map of the whole Earth, 180° west at its left and 90° north at its top.
 * Filled by the even-odd rule, a ring within another is a hole.
 */
export function traceRings(context: CanvasRenderingContext2D, rings: Rings): void {
  const { width, height } = context.canvas;
  context.beginPath();
  for (const ring of rings) {
    for (let at = 0; at < ring.length; at += 2) {
      const x = ((Number(ring[at + 1]) + 180) / 360) * width;
      const y = ((90 - Number(ring[at])) / 180) * height;
      if (at === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
  }
}
