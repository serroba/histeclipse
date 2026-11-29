/**
 * Comets by apparition (#1329): their orbits loaded the first time the layer is on, each comet
 * drawn where it is on the return it is on at the moment shown, a tap on a name opening its
 * card.
 */

import { apparitionAt, loadComets, type Comet } from '../../astro/comets';
import { loadOnce } from '../../state/loadOnce';
import { feature } from '../feature';
import { cometCard } from './card';
import { cometLayer } from './cometLayer';
import { sceneComets } from './sceneComets';
import './comets.css';

export const cometsFeature = feature({
  id: 'comets',
  needs: ['cards', 'ephemerides'],
  picks: 'comet',
  // On or off with its layer.
  watches: (state) => [state.layers],
  mount(context) {
    const drawn = context.globe.addLayer(cometLayer);
    const load = loadOnce<readonly Comet[]>({
      fetch: () => loadComets(`${context.base}data/comets.json`, context.fetchJson),
      what: 'the comets',
      context,
    });
    let on = false;
    let shownAt: number | null = null;

    return {
      show(state, jdTT) {
        shownAt = jdTT;
        on = state.mode === 'globe' && state.ma === null && state.layers.has('comets');
        if (!on) {
          drawn.update(null);
          return;
        }
        const planets = context.ephemerides.planets();
        if (planets === null) void context.ephemerides.loadPlanets();
        const comets = load.value();
        if (comets === null) {
          load.want();
          return;
        }
        // From Earth's centre, as the scene places everything.
        const earth = planets?.heliocentric('earth', jdTT) ?? null;
        if (earth === null) return;
        drawn.update(sceneComets(comets, jdTT, earth));
      },
      load: () => load.report(on),
      pick(id) {
        const comet = load.value()?.find((each) => each.key === id);
        const apparition =
          comet === undefined || shownAt === null ? null : apparitionAt(comet, shownAt);
        if (comet !== undefined && apparition !== null && shownAt !== null) {
          context.cards.show(cometCard(comet, apparition, shownAt));
        }
      },
    };
  },
});
