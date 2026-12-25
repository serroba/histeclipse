/**
 * The map of Rain, drought and heat painted over Earth's surface (#530): coloured once when it
 * is first shown, then stretched over the map at each repaint. Its image is the 1° grid, 90°N to
 * 90°S and 180°W to 180°E, as the map is.
 */

import { shadedTrendColours, type TrendScale } from '../../data/trendColours';
import { HISTORY_PAINT_ORDER, type LayerFactory } from '../../globe/layerHost';
import { colouredCanvas, type Packed } from '../../util/packedImage';

export interface PaintedTrend {
  /** Which map it is: painted again only when this changes. */
  readonly id: string;
  readonly packed: Packed;
  readonly bound: number;
  readonly scale: TrendScale;
}

/** The map to paint; null takes it away. */
export const rainLayer: LayerFactory<PaintedTrend | null> = (host) => {
  const slot = host.historyPaint(HISTORY_PAINT_ORDER.rain);
  let shown: string | null = null;
  return {
    update(trend) {
      host.container.dataset['rain'] = trend?.id ?? 'off';
      if ((trend?.id ?? null) === shown) return;
      shown = trend?.id ?? null;
      if (trend === null) {
        slot.show(null);
        return;
      }
      const { packed, bound, scale } = trend;
      const map = colouredCanvas(packed, shadedTrendColours(packed.data, bound, scale));
      slot.show((canvas) => {
        canvas.getContext('2d')?.drawImage(map, 0, 0, canvas.width, canvas.height);
      });
    },
  };
};
