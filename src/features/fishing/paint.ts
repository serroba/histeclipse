/** Fishing painted on the sea (#2081): each area in the colour of what is landed from it. */

import { landedPerKm, type Fishing } from '../../data/fishing';
import { HISTORY_PAINT_ORDER, type LayerFactory } from '../../globe/layerHost';
import { traceRings, type Rings } from '../../util/packedRings';
import { landedColour } from './colours';

export interface Shown {
  readonly fishing: Fishing;
  readonly year: number;
}

/** The land, dimmed, so that the sea is what one looks at. */
const DIM = 'rgb(16 20 28 / 0.35)';
/** The line round each area. */
const EDGE = 'rgb(255 236 226 / 0.3)';

/** Whether a side of an outline is only where the flat map is cut: down the date line, or a pole. */
export const isCut = (north: number, east: number, toNorth: number, toEast: number): boolean =>
  (Math.abs(east) >= 180 && east === toEast) || (Math.abs(north) >= 90 && north === toNorth);

/** Draws an area's outline, but not along the map's own cuts. */
function drawEdges(context: CanvasRenderingContext2D, rings: Rings): void {
  const { width, height } = context.canvas;
  const go = (how: 'moveTo' | 'lineTo', north: number, east: number): void => {
    context[how](((east + 180) / 360) * width, ((90 - north) / 180) * height);
  };
  context.beginPath();
  for (const ring of rings) {
    let [north, east] = [ring.at(-2) ?? 0, ring.at(-1) ?? 0];
    go('moveTo', north, east);
    for (let at = 0; at < ring.length; at += 2) {
      const [toNorth, toEast] = [ring[at] ?? 0, ring[at + 1] ?? 0];
      go(isCut(north, east, toNorth, toEast) ? 'moveTo' : 'lineTo', toNorth, toEast);
      [north, east] = [toNorth, toEast];
    }
  }
  context.stroke();
}

function paint(canvas: HTMLCanvasElement, { fishing, year }: Shown): void {
  const context = canvas.getContext('2d');
  if (context === null) return;
  context.save();
  context.fillStyle = DIM;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = EDGE;
  context.lineWidth = canvas.width / 2048;
  for (const area of fishing.areas) {
    traceRings(context, area.rings);
    // Even-odd: a ring within another is an island.
    context.fillStyle = landedColour(landedPerKm(fishing, area, year));
    context.fill('evenodd');
    drawEdges(context, area.rings);
  }
  context.restore();
}

/** The areas in a year; null takes them away. */
export const fishingLayer: LayerFactory<Shown | null> = (host) => {
  const slot = host.historyPaint(HISTORY_PAINT_ORDER.fishing);
  let drawn: Shown | null = null;
  return {
    update(shown) {
      host.container.dataset['fishing'] = shown === null ? 'off' : String(shown.year);
      if (shown?.fishing === drawn?.fishing && shown?.year === drawn?.year) return;
      drawn = shown;
      slot.show(
        shown === null
          ? null
          : (canvas) => {
              paint(canvas, shown);
            },
      );
    },
  };
};
