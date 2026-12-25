/**
 * The countries coloured on the globe by their part of the carbon budget (#535). The map is painted
 * again only when a country's colour changes, which as the years play is seldom.
 */

import type { CountryShape } from '../../data/nationalCarbon';
import { traceRings } from '../../globe/empireCanvas';
import { HISTORY_PAINT_ORDER, type LayerFactory } from '../../globe/layerHost';

export interface PaintedCountry {
  readonly shape: CountryShape;
  readonly colour: string;
}

const OPACITY = 0.85;
/** Over the ground first, so bare sand or snow is not taken for a bright colour. */
const SHADE = 'rgb(8 12 26 / 0.8)';

/** The countries to paint, in order; null takes them away. */
export const nationsLayer: LayerFactory<readonly PaintedCountry[] | null> = (host) => {
  const slot = host.historyPaint(HISTORY_PAINT_ORDER.nations);
  let painted = '';
  return {
    update(countries) {
      const key = countries?.map(({ shape, colour }) => `${shape.code}${colour}`).join() ?? '';
      host.container.dataset['nations'] = String(countries?.length ?? 'off');
      if (key === painted) return;
      painted = key;
      slot.show(
        countries === null
          ? null
          : (canvas) => {
              const context = canvas.getContext('2d');
              if (context === null) return;
              context.save();
              context.fillStyle = SHADE;
              context.fillRect(0, 0, canvas.width, canvas.height);
              context.globalAlpha = OPACITY;
              context.lineJoin = 'round';
              context.lineWidth = 1;
              context.strokeStyle = '#10152a';
              for (const { shape, colour } of countries) {
                context.fillStyle = colour;
                for (const ring of shape.rings) {
                  traceRings(context, [ring], true, () => {
                    context.fill();
                    context.stroke();
                  });
                }
              }
              context.restore();
            },
      );
    },
  };
};
