/**
 * The well-known Roman mines, named on the globe (#2079), each beside a ring round its mine:
 * `mine:<index>` when picked. A layer on the globe's host (#379): `globe.addLayer(minePins)`.
 */

import { SURFACE_PRIORITY, type LayerFactory } from '../../globe/layerHost';
import type { NamedMine } from './worked';

/** From the name's left edge to the middle of the ring before it (`mines.css`), in pixels. */
const RING = 8.5;

export const minePins: LayerFactory<readonly NamedMine[] | null> = (host) => {
  const layer = document.createElement('div');
  layer.className = 'empire-labels mine-pins';
  host.container.append(layer);
  host.pickable(layer);
  const pins = host.surfaceLabels(SURFACE_PRIORITY.mines, layer);
  let shownKey = '';
  return {
    update(named) {
      const key = named === null ? 'off' : named.map(({ index }) => String(index)).join(' ');
      if (key === shownKey) return;
      shownKey = key;
      pins.show(
        named?.map(({ index, label, mine: [latitude, longitude] }) => {
          const element = document.createElement('button');
          element.type = 'button';
          element.className = 'empire-label mine-pin';
          element.textContent = label;
          element.dataset['pick'] = `mine:${String(index)}`;
          element.setAttribute('aria-label', `${label}, a Roman mine: details`);
          return { element, point: { latitude, longitude }, anchor: RING };
        }) ?? null,
      );
    },
  };
};
