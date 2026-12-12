/**
 * Feathered animals (#1575), in deep time: a marker to tap for each find, coloured by its
 * feathers' stage, `feather:<id>` when picked; they drift with their plates. A layer on the
 * globe's host (#379): `globe.addLayer(featherMarksLayer)`.
 */

import { SURFACE_PRIORITY, type LayerFactory } from '../../globe/layerHost';
import type { FeatherMark } from './view';
import './feathers.css';

export const featherMarksLayer: LayerFactory<readonly FeatherMark[] | null> = (host) => {
  const layer = document.createElement('div');
  layer.className = 'empire-labels feather-marks';
  host.container.append(layer);
  host.pickable(layer);
  // With the extinctions': both are deep time's finds, and layerHost.ts may not grow (#625).
  const pins = host.surfaceLabels(SURFACE_PRIORITY.extinctions, layer);
  let shownKey = '';

  return {
    update(marks) {
      const key = marks === null ? 'off' : marks.map(({ find }) => find.id).join(' ');
      // The same finds as before (as time plays, they drift with their plates): moved.
      if (key === shownKey) {
        if (marks !== null) pins.move(marks.map(({ point }) => point));
        return;
      }
      shownKey = key;
      pins.show(
        marks?.map(({ find, point }) => {
          const element = document.createElement('button');
          element.type = 'button';
          element.className = `empire-label feather-mark is-stage-${find.stage}`;
          element.dataset['pick'] = `feather:${find.id}`;
          const name = document.createElement('span');
          name.className = 'feather-name';
          name.textContent = find.taxon;
          element.append(name);
          element.setAttribute('aria-label', `${find.taxon}: details`);
          return { element, point };
        }) ?? null,
      );
      host.container.dataset['feathers'] = marks === null ? 'off' : String(marks.length);
    },
  };
};
