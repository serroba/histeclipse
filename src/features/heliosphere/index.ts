/**
 * The heliosphere's edges (#1329): the Voyagers' crossings loaded the first time the zoom
 * draws them (#2245) or the layer is on, the edges drawn about the Sun at the moment shown. A tap
 * on a crossing glides to it, and tells of it beside the view.
 */

import { loadHeliosphere, type Heliosphere } from '../../astro/heliosphere';
import { sunPositionJ2000 } from '../../astro/precession';
import { followed } from '../../globe/smallBodies';
import { loadOnce } from '../../state/loadOnce';
import type { JulianDay } from '../../time/julianDay';
import { feature } from '../feature';
import { beyond } from '../../ui/told/beyond';
import { crossingCard, sceneEdges } from './edges';
import { edgesLayer } from './edgesLayer';
import './heliosphere.css';

/** The nearest the camera stays to the Sun, km: some 290 AU, where the edges show in full. */
const EDGES_IN_VIEW = 4.3e10;

export const heliosphereFeature = feature({
  id: 'heliosphere',
  needs: ['cards', 'camera'],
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
    /** The crossing told of. */
    let told: string | null = null;

    return {
      show(state, jdTT) {
        const opacity = followed(state, 'heliosphere');
        on = opacity > 0 && state.layers.has('heliosphere');
        if (opacity === 0) {
          told = null;
          drawn.update(null);
          context.cards.tell('heliosphere', null);
          return;
        }
        const heliosphere = load.value();
        if (heliosphere === null) {
          load.want();
          return;
        }
        const edges = sceneEdges(heliosphere, sunPositionJ2000(jdTT as JulianDay), told);
        drawn.update({ ...edges, opacity });
      },
      load: () => load.report(on),
      pick(id) {
        const crossing = load.value()?.crossings[Number(id)];
        if (crossing === undefined) return;
        context.cards.tell('heliosphere', {
          key: `crossing ${id}`,
          card: crossingCard(crossing),
          away: () => {
            told = null;
            context.refresh();
          },
        });
        told = id;
        context.refresh();
        const camera = beyond(crossing.km, EDGES_IN_VIEW);
        context.change((state) => ({ ...state, focus: 'sun', view: 'free', on: null, camera }));
        context.camera.setCamera(camera);
      },
    };
  },
});
