/**
 * Sediment cores whose mud holds the year shown (#1502): a small core to tap at each, `core:<n>`
 * when picked, ringed in a year whose caesium-137 it marks. A layer on the globe's host (#379):
 * `globe.addLayer(coreLayer)`.
 */

import type { CoreMark } from '../../data/cores';
import { SURFACE_PRIORITY, type LayerFactory } from '../../globe/layerHost';
import './cores.css';

export const coreLayer: LayerFactory<readonly CoreMark[] | null> = (host) => {
  const layer = document.createElement('div');
  layer.className = 'empire-labels core-marks';
  host.container.append(layer);
  host.pickable(layer);
  // Small marks like the volcanoes', placed among the names with them.
  const pins = host.surfaceLabels(SURFACE_PRIORITY.volcanoes, layer);
  // What is shown, so a year with the same cores changes nothing on the page.
  let shownKey = '';

  return {
    update(marks) {
      const key =
        marks === null
          ? 'off'
          : marks.map(({ index, peak }) => `${String(index)}${peak ?? ''}`).join(' ');
      if (key === shownKey) return;
      shownKey = key;
      pins.show(
        marks?.map(({ core, index, point, peak }) => {
          const element = document.createElement('button');
          element.type = 'button';
          element.className = `empire-label core-mark${peak === null ? '' : ' is-peak'}`;
          element.dataset['pick'] = `core:${String(index)}`;
          element.setAttribute(
            'aria-label',
            `${core.name}: its core${peak === null ? '' : `, which marks ${peak}`}`,
          );
          element.title = core.name;
          return { element, point };
        }) ?? null,
      );
      host.container.dataset['cores'] = marks === null ? 'off' : String(marks.length);
      host.container.dataset['corePeaks'] =
        marks === null ? '0' : String(marks.filter((mark) => mark.peak !== null).length);
    },
  };
};
