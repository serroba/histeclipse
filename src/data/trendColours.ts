/**
 * The colours of a map of trends (#589, #530), packed as an image on the 1° grid, 90°N first and
 * 180°W first: R the trend from −bound to +bound, B 255 where it is significant at 10%, A 255
 * where there is data. A scale is three colours: falling, near no change, rising.
 */

type Rgb = readonly [number, number, number];

export interface TrendScale {
  readonly falling: Rgb;
  readonly level: Rgb;
  readonly rising: Rgb;
}

/** Colder, blue; warmer, deep red. */
export const HEAT_SCALE: TrendScale = {
  falling: [40, 80, 200],
  level: [235, 230, 220],
  rising: [190, 40, 20],
};

/** Drier, brown; wetter, blue-green: never the scale of heat. */
export const WATER_SCALE: TrendScale = {
  falling: [140, 81, 10],
  level: [240, 236, 224],
  rising: [1, 118, 108],
};

/** Less oxygen, purple; more, green: neither heat's scale nor rain's. */
export const OXYGEN_SCALE: TrendScale = {
  falling: [118, 42, 131],
  level: [240, 236, 240],
  rising: [27, 120, 55],
};

/** The map's trend from its byte: 0 is −bound, 255 is +bound. */
export function trendOf(byte: number, bound: number): number {
  return -bound + (byte / 255) * 2 * bound;
}

function mix(from: Rgb, to: Rgb, share: number): Rgb {
  const step = (a: number, b: number): number => Math.round(a + (b - a) * share);
  return [step(from[0], to[0]), step(from[1], to[1]), step(from[2], to[2])];
}

/** How opaque a value is drawn where it is not significant, against where it is. */
export const NOT_SIGNIFICANT = 0.35;

/** What a map over land and sea is laid on, so bare sand or snow is not taken for a colour. */
export const SHADE: Rgb = [16, 21, 42];
const SHADED_OPACITY = 0.9;

/** A trend's colour: graded from pale at no change to deep at the bound, so small ones read apart. */
function colourOf(trend: number, strength: number, scale: TrendScale): Rgb {
  return mix(scale.level, trend < 0 ? scale.falling : scale.rising, Math.sqrt(strength));
}

/** Each pixel with data, painted by its trend, its strength against the bound and its clearness. */
function painted(
  packed: Uint8ClampedArray,
  bound: number,
  paint: (trend: number, strength: number, clear: boolean) => readonly number[],
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(packed.length);
  const bytes = new DataView(packed.buffer, packed.byteOffset, packed.byteLength);
  for (let at = 0; at + 3 < packed.length; at += 4) {
    if (bytes.getUint8(at + 3) === 0) continue;
    const trend = trendOf(bytes.getUint8(at), bound);
    const strength = Math.min(1, Math.abs(trend) / bound);
    out.set(paint(trend, strength, bytes.getUint8(at + 2) > 127), at);
  }
  return out;
}

/**
 * Colour each pixel of a packed map (RGBA bytes) by its trend: its hue by sign, its strength by
 * size against the bound, faded where not significant, nothing where there is no data.
 */
export function trendColours(
  packed: Uint8ClampedArray,
  bound: number,
  scale: TrendScale,
): Uint8ClampedArray {
  return painted(packed, bound, (trend, strength, clear) => [
    ...colourOf(trend, strength, scale),
    Math.round(255 * (0.35 + 0.5 * strength) * (clear ? 1 : NOT_SIGNIFICANT)),
  ]);
}

/** The same on a dark ground: the scale's own colours where clear, sunk into the dark where not. */
export function shadedTrendColours(
  packed: Uint8ClampedArray,
  bound: number,
  scale: TrendScale,
): Uint8ClampedArray {
  return painted(packed, bound, (trend, strength, clear) => {
    const colour = colourOf(trend, strength, scale);
    return [
      ...(clear ? colour : mix(SHADE, colour, NOT_SIGNIFICANT)),
      Math.round(255 * SHADED_OPACITY),
    ];
  });
}
