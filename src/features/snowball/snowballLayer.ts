/**
 * The snowball glaciations (#1547), in deep time: a marker to tap for each place, the province
 * argued to have set one off larger than where one is read in the rocks, named,
 * `snowball:<site>` when picked; they drift with their plates. A layer on the globe's host:
 * `globe.addLayer(snowballLayer)`.
 */

import { SURFACE_PRIORITY, type LayerFactory } from '../../globe/layerHost';
import type { SnowballMark } from './view';
import './snowball.css';

export const snowballLayer: LayerFactory<readonly SnowballMark[] | null> = (host) => {
  const layer = document.createElement('div');
  layer.className = 'empire-labels snowball-marks';
  host.container.append(layer);
  host.pickable(layer);
  // Just after the extinctions' names, before the fossils'.
  const pins = host.surfaceLabels(SURFACE_PRIORITY.extinctions + 1, layer);
  let shownKey = '';

  return {
    update(marks) {
      const key =
        marks === null
          ? 'off'
          : marks.map(({ site, glaciation }) => `${glaciation.id}:${site.id}`).join(' ');
      // The same places as before (as time plays, they drift with their plates): moved.
      if (key === shownKey) {
        if (marks !== null) pins.move(marks.map(({ point }) => point));
        return;
      }
      shownKey = key;
      pins.show(
        marks?.map(({ site, glaciation, point }) => {
          const element = document.createElement('button');
          element.type = 'button';
          element.className = `empire-label snowball-mark is-${site.role}`;
          element.dataset['pick'] = `snowball:${site.id}`;
          const name = document.createElement('span');
          name.className = 'snowball-name';
          name.textContent = site.name;
          element.append(name);
          element.setAttribute('aria-label', `${site.name}, ${glaciation.title}: details`);
          return { element, point };
        }) ?? null,
      );
      host.container.dataset['snowball'] = marks === null ? 'off' : String(marks.length);
    },
  };
};
