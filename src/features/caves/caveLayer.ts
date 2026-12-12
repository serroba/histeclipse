/**
 * Caves with a speleothem growing at the moment shown, in deep time (#1493): a small stalagmite to
 * tap at each, `cave:<id>` when picked, with its name on a screen reader's.
 * A layer on the globe's host (#379): `globe.addLayer(caveLayer)`.
 */

import type { CaveMark } from '../../data/caves';
import { SURFACE_PRIORITY, type LayerFactory } from '../../globe/layerHost';
import './caves.css';

export const caveLayer: LayerFactory<readonly CaveMark[] | null> = (host) => {
  const layer = document.createElement('div');
  layer.className = 'empire-labels cave-marks';
  host.container.append(layer);
  host.pickable(layer);
  // The volcanoes' place among the names: they show in historical time only, caves in deep time.
  const pins = host.surfaceLabels(SURFACE_PRIORITY.volcanoes, layer);
  // What is shown, so a moment with the same caves changes nothing on the page.
  let shownKey = '';

  return {
    update(marks) {
      const key = marks === null ? 'off' : marks.map(({ cave }) => String(cave.id)).join(' ');
      if (key === shownKey) return;
      shownKey = key;
      pins.show(
        marks?.map(({ cave, point }) => {
          const element = document.createElement('button');
          element.type = 'button';
          element.className = 'empire-label cave-mark';
          element.dataset['pick'] = `cave:${String(cave.id)}`;
          element.setAttribute('aria-label', `${cave.name}: its record`);
          element.title = cave.name;
          return { element, point };
        }) ?? null,
      );
      host.container.dataset['caves'] = marks === null ? 'off' : String(marks.length);
    },
  };
};
