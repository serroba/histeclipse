/**
 * Groundwater painted on the ground (#2081): each aquifer in the colour of its trend, or each
 * square of wells in the colour of its change by the year shown.
 */

import type { Groundwater } from '../../data/groundwater';
import { HISTORY_PAINT_ORDER, type LayerFactory } from '../../globe/layerHost';
import { COLOURS, FEW_WELLS, stepOf } from './steps';

/** What is painted: the aquifers' trends, or the squares in a year. */
export interface Shown {
  readonly water: Groundwater;
  /** The year of the squares; null for the aquifers' trends. */
  readonly year: number | null;
}

/** The rest of the ground, a little darker, so the colours stand out from its own. */
const DIM = 'rgb(16 20 28 / 0.35)';
const SOLID = 0.88;
const PALE = 0.45;

function paintAquifers(context: CanvasRenderingContext2D, { aquifers }: Groundwater): void {
  const { width, height } = context.canvas;
  // The largest first, so a small one within it is not hidden.
  for (const { rings, trend, wells } of aquifers) {
    context.globalAlpha = wells < FEW_WELLS ? PALE : SOLID;
    context.fillStyle = COLOURS[stepOf(trend, 'trend')];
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
    // Even-odd: a ring within another is a hole.
    context.fill('evenodd');
  }
}

function paintSquares(
  context: CanvasRenderingContext2D,
  { squares, first }: Groundwater,
  year: number,
): void {
  const [across, down] = [context.canvas.width / 360, context.canvas.height / 180];
  context.globalAlpha = SOLID;
  for (const { south, west, change } of squares) {
    const metres = change[year - first] ?? null;
    if (metres === null) continue;
    context.fillStyle = COLOURS[stepOf(metres, 'years')];
    context.fillRect((west + 180) * across, (89 - south) * down, across, down);
  }
}

/** The aquifers or the squares; null takes them away. */
export const groundwaterLayer: LayerFactory<Shown | null> = (host) => {
  const slot = host.historyPaint(HISTORY_PAINT_ORDER.groundwater);
  let drawn: Shown | null = null;
  return {
    update(shown) {
      host.container.dataset['groundwater'] =
        shown === null ? 'off' : String(shown.year ?? 'trend');
      if (shown?.water === drawn?.water && shown?.year === drawn?.year) return;
      drawn = shown;
      slot.show(
        shown === null
          ? null
          : (canvas) => {
              const context = canvas.getContext('2d');
              if (context === null) return;
              context.save();
              context.fillStyle = DIM;
              context.fillRect(0, 0, canvas.width, canvas.height);
              if (shown.year === null) paintAquifers(context, shown.water);
              else paintSquares(context, shown.water, shown.year);
              context.restore();
            },
      );
    },
  };
};
