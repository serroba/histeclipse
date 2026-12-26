/**
 * Lines drawn over the halo's bands as thin ribbons (#2062, #2080): what is left of a split curve,
 * what the bands are measured against, or another study's figures.
 *
 * Pure.
 */

import type { HaloDrawing } from './curve';
import { angleOf, asLight, joined, OVER_BANDS, polar, type HaloFrame } from './haloShape';
import type { Triangles } from './haloShape';
import { valueAt, type Tint } from './model';

/** Half the width of a line, Earth radii. */
const LINE_HALF_WIDTH = 0.006;
/** How much of its colour a line keeps after the year shown. */
const LATER_KEEPS = 0.45;

/** What a ribbon runs along: a value a year, each as far out as the bands' would be. */
interface Along {
  readonly first: number;
  readonly values: readonly number[];
  readonly light: Tint;
}

/** A line of a value a year, from one of its years to another, a hair nearer the reader. */
export function ribbon(
  { first, values, light }: Along,
  frame: HaloFrame,
  from: number,
  to: number,
): Triangles {
  const positions: number[] = [];
  const colours: number[] = [];
  const at = (year: number, side: 1 | -1) => {
    const radius =
      frame.base + valueAt(values, year - first) * frame.scale + side * LINE_HALF_WIDTH;
    const [x, y] = polar(radius, angleOf(frame, year));
    return [x, y, OVER_BANDS];
  };
  for (let year = from; year < to; year += 1) {
    const [near, on, out, up] = [at(year, -1), at(year + 1, -1), at(year + 1, 1), at(year, 1)];
    positions.push(...[near, on, out, near, out, up].flat());
    for (let corner = 0; corner < 6; corner += 1) colours.push(...light);
  }
  return { positions, colours };
}

/** A curve's own lines, whole: as far as the year shown in full colour, and dimmer after it. */
export function overLines({ lines = [] }: HaloDrawing, frame: HaloFrame, year: number): Triangles {
  return joined(
    ...lines.flatMap(({ first, values, tint }) => {
      const light = asLight(tint);
      const last = first + values.length - 1;
      const reached = Math.min(last, Math.max(first, Math.round(year)));
      const [red, green, blue] = light.map((part) => part * LATER_KEEPS) as [
        number,
        number,
        number,
      ];
      return [
        ribbon({ first, values, light }, frame, first, reached),
        ribbon({ first, values, light: [red, green, blue] }, frame, reached, last),
      ];
    }),
  );
}
