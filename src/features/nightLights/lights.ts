/**
 * The lights at night painted on the ground (#2081): the whole Earth as at night, whatever the
 * hour, as each map gathers a year of nights, and the lights over it from amber to near white.
 * Painted, not hung over the globe, so it shows on the flat map too.
 */

import { HISTORY_PAINT_ORDER, type LayerFactory } from '../../globe/layerHost';
import { coloured, type PackedMonth } from '../../globe/packedMaps';

/** A year's map and where it lies, in degrees; it reaches all round. */
export interface LitYear {
  readonly map: PackedMonth;
  readonly north: number;
  readonly south: number;
}

/** The ground at night, a little of it showing through. */
const NIGHT = 'rgba(5, 10, 26, 0.93)';
/** The brightest byte a picture holds. */
const FULL = 252;
/** Red, green, blue and opacity, of 255, along the byte's range: faint, a town, a city's heart. */
const STOPS = [
  [0, 255, 138, 46, 0],
  [0.08, 255, 146, 54, 70],
  [0.45, 255, 190, 104, 225],
  [0.75, 255, 226, 170, 255],
  [1, 255, 250, 232, 255],
] as const;

/** Each byte's colour, a whole pixel at a time. */
function palette(): Uint32Array {
  const made = new Uint8ClampedArray(256 * 4);
  // Dark ground stays clear: the first colour is left at nothing.
  for (let byte = 1; byte < 256; byte += 1) {
    const at = Math.min(1, byte / FULL);
    const above = Math.max(
      1,
      STOPS.findIndex(([stop]) => stop >= at),
    );
    const [low, high] = [STOPS[above - 1] ?? STOPS[0], STOPS[above] ?? STOPS[4]];
    const mix = (at - low[0]) / (high[0] - low[0]);
    for (const part of [1, 2, 3, 4] as const)
      made[byte * 4 + part - 1] = low[part] + mix * (high[part] - low[part]);
  }
  return new Uint32Array(made.buffer);
}

let kept: Uint32Array | null = null;

/** A picture's bytes as lights over the night; dark ground is left clear. */
export function lightColours(packed: Uint8ClampedArray): Uint8ClampedArray {
  kept ??= palette();
  // Five million pixels a year: whole ones are written, to keep a phone's frame short.
  const made = new Uint32Array(packed.length / 4);
  for (let at = 0; at < made.length; at += 1) made[at] = kept[packed[at * 4] ?? 0] ?? 0;
  return new Uint8ClampedArray(made.buffer);
}

/** The lights of the year given, over the night; null brings the day back. */
export const nightLightsLayer: LayerFactory<LitYear | null> = (host) => {
  const slot = host.historyPaint(HISTORY_PAINT_ORDER.nightLights);
  let shown: LitYear['map'] | null = null;
  return {
    update(lit) {
      host.container.dataset['nightLights'] = lit === null ? 'off' : 'on';
      if ((lit?.map ?? null) === shown) return;
      shown = lit?.map ?? null;
      const map = lit === null ? null : coloured(lit.map);
      slot.show(
        lit === null || map === null
          ? null
          : (canvas) => {
              const context = canvas.getContext('2d');
              if (context === null) return;
              const { width, height } = canvas;
              context.fillStyle = NIGHT;
              context.fillRect(0, 0, width, height);
              const top = ((90 - lit.north) / 180) * height;
              const deep = ((lit.north - lit.south) / 180) * height;
              context.drawImage(map, 0, top, width, deep);
            },
      );
    },
  };
};
