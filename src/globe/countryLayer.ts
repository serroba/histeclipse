/** Fixed national outlines shared by the energy and carbon maps. Repaint only on a change of colour or selection. */
import type { CountryShape } from '../data/nationalCarbon';
import { traceRings } from './empireCanvas';
import { HISTORY_PAINT_ORDER, type LayerFactory } from './layerHost';

export interface PaintedCountry {
  readonly shape: CountryShape;
  readonly colour: string;
  readonly selected?: boolean;
}

const OPACITY = 0.85;
/** Over the ground first, so bare sand or snow is not taken for a bright colour. */
const SHADE = 'rgb(8 12 26 / 0.8)';

/** The countries to paint, in order; null takes them away. */
export function countryLayer(
  id: 'nations' | 'energy',
): LayerFactory<readonly PaintedCountry[] | null> {
  return (host) => {
    const slot = host.historyPaint(HISTORY_PAINT_ORDER[id]);
    let painted = '';
    return {
      update(countries) {
        const key =
          countries
            ?.map(
              ({ shape, colour, selected }) =>
                `${shape.code}${colour}${selected === true ? '*' : ''}`,
            )
            .join() ?? '';
        host.container.dataset[id] = String(countries?.length ?? 'off');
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
                // Draw the selected border last, without covering smaller neighbours.
                const selected = countries.find((row) => row.selected === true);
                if (selected) {
                  context.globalAlpha = 1;
                  context.lineWidth = 3;
                  context.strokeStyle = '#fff';
                  for (const ring of selected.shape.rings) {
                    traceRings(context, [ring], true, () => {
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
}

export const nationsLayer = countryLayer('nations');
