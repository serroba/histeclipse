/**
 * One genus's finds (#309), or a group of genera's, marked on the globe in deep time: a ring at
 * each site where it was found in the moment's step, over the fossil counts. A layer on the
 * globe's host (#379): `globe.addLayer(findsLayer)`.
 */

import type { LineageGroup, TrackPoint } from '../../data/lineages';
import { SURFACE_PRIORITY, type LayerFactory } from '../../globe/layerHost';

/** The sites to ring, and whose group's colour they take; null for none. */
export interface Finds {
  readonly keys?: readonly string[];
  readonly group: LineageGroup;
  readonly sites: readonly TrackPoint[];
}

export const findsLayer: LayerFactory<Finds | null> = (host) => {
  const layer = document.createElement('div');
  layer.className = 'empire-labels fossil-finds';
  host.container.append(layer);
  const pins = host.surfaceLabels(SURFACE_PRIORITY.fossilFinds, layer);
  let shownKey = '';
  let interactive = false;

  return {
    update(finds) {
      const key =
        finds === null
          ? 'off'
          : `${finds.group} ${finds.sites
              .map((site) => `${String(site.latitude)},${String(site.longitude)}`)
              .join(' ')}`;
      const identity = key + (finds?.keys?.join(' ') ?? '');
      if (identity === shownKey) return;
      shownKey = identity;
      if (finds?.keys && !interactive) {
        interactive = true;
        host.pickable(layer);
      }
      pins.show(
        finds?.sites.map((site, index) => {
          const id = finds.keys?.[index];
          const element = document.createElement(id === undefined ? 'span' : 'button');
          if (id !== undefined) {
            element.dataset['pick'] = 'fossil:' + id;
            element.dataset['atlasId'] = id;
            element.setAttribute('type', 'button');
          }
          element.className = `empire-label fossil-find is-${finds.group}`;
          element.title = `${String(site.finds)} ${site.finds === 1 ? 'find' : 'finds'}`;
          return { element, point: site };
        }) ?? null,
      );
      host.container.dataset['fossilFinds'] = finds === null ? 'off' : String(finds.sites.length);
    },
  };
};
