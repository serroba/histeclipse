/**
 * Maps of the change since 1850–1900 painted over Earth's surface: the IPCC's projected ones by
 * warming level (#523), and the measured ones by year (#2181). One scale of colours for both, so
 * a year's measured map can be set beside a level's.
 */

import type { countryRings } from '../data/namedPeriods';
import {
  changeAt,
  warmingAgreementAt,
  type ChangeGrid,
  type WarmingMap,
} from '../data/warmingLevels';
import { elementAt } from '../util/arrays';
import { traceRings } from './empireCanvas';
import type { HistoryPainter } from './layerHost';

type Outlines = ReturnType<typeof countryRings> | null;

export interface ClimateProjection {
  readonly map: WarmingMap;
  readonly countries: Outlines;
  readonly agreement: boolean;
}

/** A change measured: where there was no measurement it holds none, and is painted grey. */
export interface MeasuredChange {
  readonly map: ChangeGrid;
  readonly countries: Outlines;
}

// Same fixed stops for every level, as in the panel. Temperature follows the historical change
// scale, with a pale middle for little change. Rainfall is centred on zero so drier and wetter
// always read as brown and teal, even as the extremes change.
type Stop = readonly [number, number, number, number];
export const TEMPERATURE: readonly Stop[] = [
  [-4, 69, 117, 180],
  [-2, 116, 173, 209],
  [-1, 171, 217, 233],
  [0, 255, 247, 222],
  [1, 254, 224, 144],
  [2, 253, 174, 97],
  [4, 215, 48, 39],
  [10, 165, 0, 38],
];
const RAINFALL: readonly Stop[] = [
  [-40, 140, 81, 10],
  [-20, 216, 163, 81],
  [0, 245, 244, 233],
  [20, 85, 187, 181],
  [40, 1, 102, 94],
];

/** Where nothing was measured: a grey outside both ends of the scale. */
export const UNMEASURED: readonly [number, number, number] = [112, 118, 132];

/** Colour the same nodes as the point readout, once before scaling to the overlay. */
function colours(map: ChangeGrid, scale: readonly Stop[]): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = map.columns;
  canvas.height = map.rows;
  const context = canvas.getContext('2d');
  if (context === null) return null;
  const image = context.createImageData(map.columns, map.rows);
  for (let at = 0; at < image.data.length; at += 4) {
    const value = changeAt(map, at);
    image.data[at + 3] = 255;
    if (value === null) {
      image.data.set(UNMEASURED, at);
      continue;
    }
    let end = 1;
    while (end < scale.length - 1 && value > elementAt(scale, end)[0]) end++;
    const [a, r, g, b] = elementAt(scale, end - 1);
    const [z, red, green, blue] = elementAt(scale, end);
    const mix = Math.max(0, Math.min(1, (value - a) / (z - a)));
    image.data[at] = r + mix * (red - r);
    image.data[at + 1] = g + mix * (green - g);
    image.data[at + 2] = b + mix * (blue - b);
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

/**
 * Clip the strokes to whole nodes. Blending the mask would make weak signals along every
 * boundary between conflicting and robust ones. The first diagonals cover both categories,
 * the reverse diagonals only the conflicting cells. Each run in a row needs one rectangle.
 */
function hatch(context: CanvasRenderingContext2D, map: WarmingMap, reverse: boolean): void {
  context.save();
  context.beginPath();
  const { rows, columns } = map;
  for (let row = 0; row < rows; row++) {
    let start = -1;
    for (let column = 0; column <= columns; column++) {
      const mask =
        column === columns ? 'robust' : warmingAgreementAt(map, 4 * (row * columns + column));
      const draw = reverse ? mask === 'conflicting' : mask !== 'robust';
      if (draw && start === -1) start = column;
      if (!draw && start !== -1) {
        context.rect(start - 0.5, row - 0.5, column - start, 1);
        start = -1;
      }
    }
  }
  context.clip();
  context.beginPath();
  // Two nodes apart and half a node out of phase, so a stroke crosses even an isolated
  // one-degree cell. The same pattern repeats across both sides of the date line.
  const height = rows - 1;
  for (let x = -height + 0.5; x < columns; x += 2) {
    context.moveTo(x, reverse ? 0 : height);
    context.lineTo(x + height, reverse ? height : 0);
  }
  context.strokeStyle = 'rgba(23, 29, 50, 0.48)';
  context.lineWidth = 0.2;
  context.stroke();
  context.restore();
}

/** Today's outlines, to find one's way by; fainter under a past year's states, which have theirs. */
function outline(context: CanvasRenderingContext2D, countries: Outlines, alpha: number): void {
  if (countries === null) return;
  context.save();
  context.lineJoin = 'round';
  context.strokeStyle = `rgba(24, 27, 47, ${String(alpha)})`;
  context.lineWidth = context.canvas.width / 1360;
  traceRings(context, countries.flat(), false, () => {
    context.stroke();
  });
  context.restore();
}

/** Draw on the map's own nodes: those at ±180°, ±90° on its edges. The outer half pixels clip. */
function onNodes(
  canvas: HTMLCanvasElement,
  grid: ChangeGrid,
  draw: (context: CanvasRenderingContext2D) => void,
): CanvasRenderingContext2D | null {
  const context = canvas.getContext('2d');
  if (context === null) return null;
  context.save();
  context.scale(canvas.width / (grid.columns - 1), canvas.height / (grid.rows - 1));
  draw(context);
  context.restore();
  return context;
}

/** Paints a warming level's map, hatched where the models agree less if `agreement`. */
export function projectionPainter({
  map,
  agreement,
  countries,
}: ClimateProjection): HistoryPainter | null {
  const raster = colours(map, map.variable === 'temperature' ? TEMPERATURE : RAINFALL);
  if (raster === null) return null;
  return (canvas) => {
    const context = onNodes(canvas, map, (on) => {
      on.drawImage(raster, -0.5, -0.5);
      if (agreement) {
        hatch(on, map, false);
        hatch(on, map, true);
      }
    });
    if (context !== null) outline(context, countries, 0.72);
  };
}

/** Paints a measured map of the change in temperature (#2181), grey where nothing was measured. */
export function measuredPainter({ map, countries }: MeasuredChange): HistoryPainter | null {
  const raster = colours(map, TEMPERATURE);
  if (raster === null) return null;
  return (canvas, statesOver) => {
    const context = onNodes(canvas, map, (on) => {
      on.drawImage(raster, -0.5, -0.5);
    });
    if (context !== null) outline(context, countries, statesOver ? 0.3 : 0.72);
  };
}
