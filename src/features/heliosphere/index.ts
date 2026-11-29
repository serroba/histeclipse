/**
 * The heliosphere's edges (#1329): the Voyagers' crossings loaded the first time the layer is
 * on, the edges drawn about the Sun at the moment shown, a tap on a crossing opening its card.
 */

import { loadHeliosphere, type Heliosphere } from '../../astro/heliosphere';
import { sunPositionJ2000 } from '../../astro/precession';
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
  // On or off with its layer.
  watches: (state) => [state.layers],
  mount(context) {
    const drawn = context.globe.addLayer(edgesLayer);
    const load = loadOnce<Heliosphere>({
      fetch: () => loadHeliosphere(`${context.base}data/heliosphere.json`, context.fetchJson),
      what: 'the heliosphere’s edges',
      context,
    });
    let on = false;

    return {
      show(state, jdTT) {
        on = state.mode === 'globe' && state.ma === null && state.layers.has('heliosphere');
        if (!on) {
          drawn.update(null);
          return;
        }
        const heliosphere = load.value();
        if (heliosphere === null) {
          load.want();
          return;
        }
        drawn.update(sceneEdges(heliosphere, sunPositionJ2000(jdTT as JulianDay)));
      },
      load: () => load.report(on),
      pick(id) {
        const crossing = load.value()?.crossings[Number(id)];
        if (crossing !== undefined) context.cards.show(crossingCard(crossing));
      },
    };
  },
});
