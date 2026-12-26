/** A colour as red, green, blue and opacity, in whatever units its scale is written. */
export type Rgba = readonly [red: number, green: number, blue: number, opacity: number];

/**
 * The colour at `along` a scale of evenly spaced colours: 0 is the first, 1 the last, and what
 * lies beyond either end takes the colour of that end.
 */
export function colourAlong(stops: readonly Rgba[], along: number): Rgba {
  const at = Math.min(1, Math.max(0, along)) * (stops.length - 1);
  const made: [number, number, number, number] = [0, 0, 0, 0];
  for (const [stop, [red, green, blue, opacity]] of stops.entries()) {
    // Only the colours either side of it have a share, and the shares add up to 1.
    const share = Math.max(0, 1 - Math.abs(at - stop));
    made[0] += share * red;
    made[1] += share * green;
    made[2] += share * blue;
    made[3] += share * opacity;
  }
  return made;
}
