/** Small bodies follow the camera scale and the moment, alongside the planets (#372, #1329). */
import { isDwarfPlanet } from '../../astro/dwarfPlanets';
import { loadNearEarth, type NearEarthBody } from '../../astro/nearEarth';
import type { Triple } from '../../globe/layerHost';
import type { Globe } from '../../globe/globe';
import {
  fadeAt,
  OUTER_BODIES_FROM,
  smallBodyDistance,
  SMALL_BODY_LIMIT,
  type FadeRange,
} from '../../globe/smallBodies';
import { loadOnce } from '../../state/loadOnce';
import { onChange, type When } from '../../state/redraws';
import { PLANETS_SHOWN_BEYOND, type ViewState } from '../../state/viewState';
import type { MarkerCard } from '../../ui/markerCard';
import type { PartContext } from '../part';
import { asteroidBelt, type SceneAsteroid } from './beltLayer';
import { asteroidCard } from './card';
import { nearEarthCard, nearEarthInView } from './nearEarth';
import { asteroidPosition, isNamed, loadAsteroids, type Asteroids, type BodyGroup } from './orbits';
import './asteroids.css';

// Earth radii, following the rail's logarithmic scale. The main belt is clear from
// Planets to Saturn, then gives way to the centaurs and the bodies beyond Neptune.
const inner: FadeRange = [PLANETS_SHOWN_BEYOND, 30_000, OUTER_BODIES_FROM, 1_000_000];
const outer: FadeRange = [OUTER_BODIES_FROM, 1_000_000, 3_750_000, SMALL_BODY_LIMIT];
const ranges: Record<BodyGroup, FadeRange> = {
  'near-earth': inner,
  'main-belt': inner,
  trojan: inner,
  centaur: [60_000, OUTER_BODIES_FROM, 1_000_000, 3_750_000],
  'kuiper-belt': outer,
  'scattered-disc': outer,
  detached: outer,
};

function positions(
  data: Asteroids,
  moment: number,
  earth: Triple,
  distance: number,
): SceneAsteroid[] {
  const placed: SceneAsteroid[] = [];
  for (const asteroid of data.asteroids) {
    const alpha = fadeAt(distance, ranges[asteroid.group]);
    // Pluto already has a marker that flies to its surface.
    if (alpha === 0) continue;
    if (asteroid.dwarfPlanet && isDwarfPlanet(asteroid.name.toLowerCase())) continue;
    const [x, y, z] = asteroidPosition(asteroid, moment);
    placed.push({
      number: asteroid.number,
      name: asteroid.name,
      diameterKm: asteroid.diameterKm,
      named: isNamed(asteroid, distance),
      opacity: alpha,
      km: [x - earth[0], y - earth[1], z - earth[2]],
    });
  }
  return placed;
}

interface AsteroidContext extends Pick<
  PartContext,
  'base' | 'fetchJson' | 'store' | 'notify' | 'ephemerides'
> {
  readonly globe: Pick<Globe, 'addLayer'>;
  readonly showCard: MarkerCard['show'];
}

export function mountAsteroids(context: AsteroidContext): {
  readonly name: string;
  readonly when: When;
  draw(state: ViewState): void;
  show(state: ViewState, jdTT: number): void;
  readonly pick: (key: string) => void;
} {
  const belt = context.globe.addLayer(asteroidBelt);
  let moment: number | null = null;
  let drawn = false;
  const loading = {
    notify: context.notify,
    refresh: () => {
      draw(context.store.get());
    },
  };
  const load = loadOnce<Asteroids>({
    fetch: () => loadAsteroids(`${context.base}data/asteroids.json`, context.fetchJson),
    what: 'the asteroids',
    context: loading,
    retryInNotice: true,
  });
  const nearEarth = loadOnce<readonly NearEarthBody[]>({
    fetch: () => loadNearEarth(`${context.base}data/near-earth.json`, context.fetchJson),
    what: 'the near-Earth asteroids',
    context: loading,
    retryInNotice: true,
  });

  function draw(state: ViewState): void {
    if (moment === null) return;
    const distance = smallBodyDistance(state);
    if (distance === 0) {
      if (drawn) belt.update(null);
      drawn = false;
      return;
    }
    load.want();
    const near = fadeAt(distance, inner);
    if (near > 0) nearEarth.want();
    // The bodies part loads the planets and shows the moment again when they arrive.
    const earth = context.ephemerides.planets()?.heliocentric('earth', moment);
    const data = load.value();
    if (earth === undefined || data === null) return;
    const placed = positions(data, moment, earth, distance);
    if (near > 0) placed.push(...nearEarthInView(nearEarth.value() ?? [], moment, earth, near));
    belt.update(placed);
    drawn = true;
  }

  return {
    name: 'asteroids',
    when: onChange((state) => [smallBodyDistance(state)]),
    draw,
    show(state: ViewState, jdTT: number) {
      moment = jdTT;
      draw(state);
    },
    pick(key: string) {
      if (!key.startsWith('asteroid:') || moment === null || !drawn) return;
      const id = key.slice('asteroid:'.length);
      const close = nearEarth.value()?.find((each) => each.number === id);
      if (close !== undefined) {
        context.showCard(nearEarthCard(close, moment));
        return;
      }
      const asteroid = load.value()?.asteroids.find((each) => each.number === id);
      if (asteroid !== undefined) context.showCard(asteroidCard(asteroid, moment));
    },
  };
}
