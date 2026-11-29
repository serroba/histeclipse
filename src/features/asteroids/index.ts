/**
 * The asteroids and dwarf planets (#372, #1329), the first feature on the contract (#380): the
 * small bodies' orbits loaded the first time the layer is on, each drawn where it is at the
 * moment shown, the largest and the chosen named, a tap on a name opening its card.
 */

import { loadNearEarth, type NearEarthBody } from '../../astro/nearEarth';
import { loadOnce } from '../../state/loadOnce';
import { feature } from '../feature';
import { asteroidBelt } from './beltLayer';
import { asteroidCard } from './card';
import { nearEarthCard, nearEarthInView } from './nearEarth';
import { asteroidPosition, isNamed, loadAsteroids, type Asteroids } from './orbits';
import './asteroids.css';

export const asteroidsFeature = feature({
  id: 'asteroids',
  needs: ['cards', 'ephemerides', 'zoomRail'],
  picks: 'asteroid',
  // On or off with its layer.
  watches: (state) => [state.layers],
  mount(context) {
    const belt = context.globe.addLayer(asteroidBelt);
    const load = loadOnce<Asteroids>({
      fetch: () => loadAsteroids(`${context.base}data/asteroids.json`, context.fetchJson),
      what: 'the asteroids',
      context,
    });
    // Apophis, Bennu and Ryugu, placed piece by piece (#1329), from a file of their own.
    const nearEarth = loadOnce<readonly NearEarthBody[]>({
      fetch: () => loadNearEarth(`${context.base}data/near-earth.json`, context.fetchJson),
      what: 'the near-Earth asteroids',
      context,
    });
    let on = false;
    let shownAt: number | null = null;

    return {
      show(state, jdTT) {
        shownAt = jdTT;
        const offered = state.mode === 'globe' && state.ma === null;
        context.zoomRail.setAsteroids(offered, state.layers.has('asteroids'));
        on = offered && state.layers.has('asteroids');
        if (!on) {
          belt.update(null);
          return;
        }
        const planets = context.ephemerides.planets();
        if (planets === null) void context.ephemerides.loadPlanets();
        const asteroids = load.value();
        if (asteroids === null) {
          load.want();
          return;
        }
        // From Earth's centre, as the scene places everything.
        const earth = planets?.heliocentric('earth', jdTT) ?? null;
        if (earth === null) return;
        const [ex, ey, ez] = earth;
        const close = nearEarth.value();
        if (close === null) nearEarth.want();
        belt.update([
          ...asteroids.asteroids.map((asteroid) => {
            const [x, y, z] = asteroidPosition(asteroid, jdTT);
            return {
              number: asteroid.number,
              name: asteroid.name,
              diameterKm: asteroid.diameterKm,
              named: isNamed(asteroid),
              km: [x - ex, y - ey, z - ez] as const,
            };
          }),
          ...nearEarthInView(close ?? [], jdTT, earth),
        ]);
      },
      load: () => load.report(on),
      pick(id) {
        const close = nearEarth.value()?.find((each) => each.number === id);
        if (close !== undefined && shownAt !== null) {
          context.cards.show(nearEarthCard(close, shownAt));
          return;
        }
        const asteroids = load.value();
        const asteroid = asteroids?.asteroids.find((each) => each.number === id);
        if (asteroid !== undefined && shownAt !== null) {
          context.cards.show(asteroidCard(asteroid, shownAt));
        }
      },
    };
  },
});
