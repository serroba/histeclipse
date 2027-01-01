/**
 * The flowering-plant fossil field (#2797): a count to tap in each cell, `flower:field:<lat>:<lon>`
 * when picked. Drawn as the Fossils layer’s cells are, under the named finds.
 * `globe.addLayer(flowerFieldLayer)`.
 */

import type { FossilCell } from '../../data/fossils';
import { SURFACE_PRIORITY, type LayerFactory } from '../../globe/layerHost';
import { fieldKey } from './field';

export const flowerFieldLayer: LayerFactory<readonly FossilCell[] | null> = (host) => {
  const layer = document.createElement('div');
  layer.className = 'empire-labels fossil-cells flower-field';
  host.container.append(layer);
  host.pickable(layer);
  const pins = host.surfaceLabels(SURFACE_PRIORITY.fossils, layer);
  let shownKey = '';

  let pending: readonly FossilCell[] | null = null;
  function flush() {
    if (pending && host.container.parentElement?.hasAttribute('data-fossil-flight') !== true) {
      show(pending);
    }
  }
  host.afterRender(flush);
  function show(cells: readonly FossilCell[] | null) {
    pending = null;
    const key =
      cells === null
        ? 'off'
        : cells
            .map(
              (cell) => `${String(cell.latitude)},${String(cell.longitude)}:${String(cell.count)}`,
            )
            .join(' ');
    if (key === shownKey) return;
    shownKey = key;
    pins.show(
      cells?.map((cell) => {
        const element = document.createElement('button');
        element.type = 'button';
        element.dataset['atlasId'] = fieldKey(cell);
        element.className = 'empire-label fossil-cell is-flowering-plants';
        element.textContent = String(cell.count);
        element.dataset['pick'] = `flower:${fieldKey(cell)}`;
        const size = Math.round(Math.min(40, 16 + 3 * Math.sqrt(cell.count)));
        element.style.width = `${String(size)}px`;
        element.style.height = `${String(size)}px`;
        return { element, point: cell };
      }) ?? null,
    );
    host.container.dataset['flowerField'] = cells === null ? 'off' : String(cells.length);
  }
  return {
    update(cells) {
      if (cells === null) show(null);
      else {
        pending = cells;
        flush();
      }
    },
  };
};
