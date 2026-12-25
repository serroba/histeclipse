/**
 * The heliosphere's edges (#1329): the Voyagers' crossings loaded the first time the zoom
 * draws them (#2245) or the layer is on, the edges drawn about the Sun at the moment shown, a tap on a crossing opening its card.
 */

import { loadHeliosphere, type Heliosphere } from '../../astro/heliosphere';
import { sunPositionJ2000 } from '../../astro/precession';
import { followed } from '../../globe/smallBodies';
import { loadOnce } from '../../state/loadOnce';
import type { JulianDay } from '../../time/julianDay';
import { feature } from '../feature';
import { crossingCard, sceneEdges } from './edges';
import { edgesLayer } from './edgesLayer';
import './heliosphere.css';

export const heliosphereFeature = feature({
  id: 'heliosphere',
  needs: ['cards'],
  picks: 'heliosphere',
  // In and out with the zoom, or on with its layer.
  watches: (state) => [state.layers, followed(state, 'heliosphere')],
  mount(context) {
    const drawn = context.globe.addLayer(edgesLayer);
    const load = loadOnce<Heliosphere>({
      fetch: () => loadHeliosphere(`${context.base}data/heliosphere.json`, context.fetchJson),
      what: 'the heliosphere’s edges',
      context,
      // Drawn by the zoom, it has no chip to try again from.
      retryInNotice: true,
    });
    let on = false;

    return {
      show(state, jdTT) {
        const opacity = followed(state, 'heliosphere');
        on = opacity > 0 && state.layers.has('heliosphere');
        if (opacity === 0) {
          drawn.update(null);
          return;
        }
        const heliosphere = load.value();
        if (heliosphere === null) {
          load.want();
          return;
        }
        const edges = sceneEdges(heliosphere, sunPositionJ2000(jdTT as JulianDay));
        drawn.update({ ...edges, opacity });
      },
      load: () => load.report(on),
      pick(id) {
        const crossing = load.value()?.crossings[Number(id)];
        if (crossing !== undefined) context.cards.show(crossingCard(crossing));
      },
    };
  },
});
