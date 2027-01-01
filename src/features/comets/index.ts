/**
 * Comets by apparition (#1329): their orbits loaded the first time the view is out among the
 * planets, where the zoom draws them (#2245), or the layer is on, each comet
 * drawn where it is on the return it is on at the moment shown. A tap on a name goes to it, and
 * tells of it beside the view.
 */

import { apparitionAt, cometPosition, loadComets, type Comet } from '../../astro/comets';
import { followed } from '../../globe/smallBodies';
import { loadOnce } from '../../state/loadOnce';
import { withLayer } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import { roamer } from '../../ui/told/roamer';
import { feature } from '../feature';
import { cometCard } from './card';
import { cometLayer } from './cometLayer';
import { sceneComets } from './sceneComets';
import './comets.css';

/** The nearest the camera stays to the Sun, km: some 1.3 AU, where the zoom draws them in full. */
const COMETS_IN_VIEW = 1.95e8;

export const cometsFeature = feature({
  id: 'comets',
  needs: ['cards', 'camera', 'ephemerides'],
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
    const gone = roamer('comets', {
      tell: context.cards.tell,
      change: (update) => {
        context.change(update);
      },
      setCamera: (camera) => {
        context.camera.setCamera(camera);
      },
      refresh: () => {
        context.refresh();
      },
    });

    /** What is told of the comet gone to; null where it is on no return then. */
    function story(comets: readonly Comet[], jdTT: number): MarkerCardContent | null {
      const comet = comets.find(({ key }) => key === gone.told());
      const apparition = comet === undefined ? null : apparitionAt(comet, jdTT);
      if (comet === undefined || apparition === null) return null;
      const card = cometCard(comet, apparition, jdTT);
      if (on) return card;
      // Out there the date is put away (#1916): the layer keeps it, to follow them by. Its story
      // gives the date its place.
      const run = (): void => {
        gone.keep(null);
        context.change((state) => ({ ...state, layers: withLayer(state.layers, 'comets', true) }));
      };
      return { ...card, action: { label: 'Follow the comets by date', run } };
    }

    return {
      show(state, jdTT) {
        shownAt = jdTT;
        const opacity = followed(state, 'comets');
        on = opacity > 0 && state.layers.has('comets');
        if (opacity === 0) {
          drawn.update(null);
          gone.keep(null);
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
        drawn.update({ comets: sceneComets(comets, jdTT, earth, gone.told()), opacity });
        gone.keep(story(comets, jdTT));
      },
      load: () => load.report(on),
      pick(id) {
        const comet = load.value()?.find((each) => each.key === id);
        if (comet === undefined || shownAt === null) return;
        const apparition = apparitionAt(comet, shownAt);
        if (apparition === null) return;
        gone.go(id, cometPosition(apparition, shownAt), COMETS_IN_VIEW);
      },
    };
  },
});
