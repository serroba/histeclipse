/**
 * Comets by apparition (#1329): their orbits loaded the first time the view is out among the
 * planets, where the zoom draws them (#2245), or the layer is on, each comet
 * drawn where it is on the return it is on at the moment shown, a tap on a name opening its
 * card.
 */

import { apparitionAt, loadComets, type Comet } from '../../astro/comets';
import { followed } from '../../globe/smallBodies';
import { loadOnce } from '../../state/loadOnce';
import { withLayer } from '../../state/viewState';
import { feature } from '../feature';
import { cometCard } from './card';
import { cometLayer } from './cometLayer';
import { sceneComets } from './sceneComets';
import './comets.css';

export const cometsFeature = feature({
  id: 'comets',
  needs: ['cards', 'ephemerides'],
  picks: 'comet',
  // In and out with the zoom, or on with its layer.
  watches: (state) => [state.layers, followed(state, 'comets')],
  mount(context) {
    const drawn = context.globe.addLayer(cometLayer);
    const load = loadOnce<readonly Comet[]>({
      fetch: () => loadComets(`${context.base}data/comets.json`, context.fetchJson),
      what: 'the comets',
      context,
      // Drawn by the zoom, it has no chip to try again from.
      retryInNotice: true,
    });
    let on = false;
    let shownAt: number | null = null;

    return {
      show(state, jdTT) {
        shownAt = jdTT;
        const opacity = followed(state, 'comets');
        on = opacity > 0 && state.layers.has('comets');
        if (opacity === 0) {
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
        drawn.update({ comets: sceneComets(comets, jdTT, earth), opacity });
      },
      load: () => load.report(on),
      pick(id) {
        const comet = load.value()?.find((each) => each.key === id);
        const apparition =
          comet === undefined || shownAt === null ? null : apparitionAt(comet, shownAt);
        if (comet !== undefined && apparition !== null && shownAt !== null) {
          const card = cometCard(comet, apparition, shownAt);
          // Out there the date is put away (#1916): the layer keeps it, to follow them by.
          const run = (): void => {
            context.change((state) => ({
              ...state,
              layers: withLayer(state.layers, 'comets', true),
            }));
          };
          context.cards.show(
            on ? card : { ...card, action: { label: 'Follow the comets by date', run } },
          );
        }
      },
    };
  },
});
