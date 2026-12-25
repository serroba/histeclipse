/**
 * The map of Rain, drought and heat painted over Earth's surface (#530): coloured once when it
 * is first shown, then stretched over the map at each repaint. Its image is the 1° grid, 90°N to
 * 90°S and 180°W to 180°E, as the map is.
 */

import { shadedTrendColours, type TrendScale } from '../../data/trendColours';
import { HISTORY_PAINT_ORDER, type LayerFactory } from '../../globe/layerHost';
import type { Packed } from './rainModel';

export interface PaintedTrend {
  /** Which map it is: painted again only when this changes. */
  readonly id: string;
  readonly packed: Packed;
  readonly bound: number;
  readonly scale: TrendScale;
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

/** An image's bytes, to colour and to read a place's trend from. */
export function packedOf(
  image: CanvasImageSource & { readonly width: number; readonly height: number },
): Packed {
  const { width, height } = image;
  const context = drawing(width, height);
  context.drawImage(image, 0, 0);
  return { width, height, data: context.getImageData(0, 0, width, height).data };
}

function coloured({ packed, bound, scale }: PaintedTrend): HTMLCanvasElement {
  const { width, height, data } = packed;
  const context = drawing(width, height);
  const pixels = context.createImageData(width, height);
  pixels.data.set(shadedTrendColours(data, bound, scale));
  context.putImageData(pixels, 0, 0);
  return context.canvas;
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
      const map = coloured(trend);
      slot.show((canvas) => {
        canvas.getContext('2d')?.drawImage(map, 0, 0, canvas.width, canvas.height);
      });
    },
  };
};
