/** AR6 annual changes on today's Earth (#523). The globe and its close-up tiles share this map. */

import { HISTORY_PAINT_ORDER, type LayerFactory } from '../../globe/layerHost';
import { projectionPainter, type ClimateProjection } from '../../globe/warmingPaint';

export const climateLayer: LayerFactory<ClimateProjection | null> = (host) => {
  const slot = host.historyPaint(HISTORY_PAINT_ORDER.climateProjection);
  let shown: ClimateProjection | null = null;
  return {
    update(next) {
      // Moving the point or comparing another level in the panel leaves this same map up.
      if (
        shown?.map === next?.map &&
        shown?.agreement === next?.agreement &&
        shown?.countries === next?.countries
      )
        return;
      shown = next;
      slot.show(next === null ? null : projectionPainter(next));
      host.container.dataset['climateProjection'] =
        next === null
          ? 'off'
          : `${next.map.variable}:${String(next.map.level)}:${next.agreement ? 'agreement' : 'plain'}`;
    },
  };
};
