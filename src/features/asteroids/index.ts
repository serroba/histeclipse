/**
 * Small bodies follow the camera scale and the moment, alongside the planets (#372, #1329). A tap
 * on one's name goes to it, and tells of it beside the view.
 */
import { isDwarfPlanet } from '../../astro/dwarfPlanets';
import { loadNearEarth, nearEarthPosition, type NearEarthBody } from '../../astro/nearEarth';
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
import type { MarkerCardContent } from '../../ui/markerCard';
import { roamer } from '../../ui/told/roamer';
import type { Tell } from '../../ui/told/things';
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

const EARTH_KM = 6378;

/** A body gone to: where it is from the Sun, which group it shows with, and what is told of it. */
interface Found {
  readonly km: Triple;
  readonly group: BodyGroup;
  readonly card: MarkerCardContent;
}

function foundIn(
  nearEarth: readonly NearEarthBody[],
  asteroids: Asteroids['asteroids'],
  id: string | null,
  jdTT: number,
): Found | null {
  const close = nearEarth.find(({ number }) => number === id);
  const at = close === undefined ? null : nearEarthPosition(close, jdTT);
  if (close !== undefined && at !== null) {
    return { km: at, group: 'near-earth', card: nearEarthCard(close, jdTT) };
  }
  const asteroid = asteroids.find(({ number }) => number === id);
  if (asteroid === undefined) return null;
  const { group } = asteroid;
  return { km: asteroidPosition(asteroid, jdTT), group, card: asteroidCard(asteroid, jdTT) };
}

/** The one told of is named, before any whose name would meet its. */
function toldFirst(placed: readonly SceneAsteroid[], told: string | null): SceneAsteroid[] {
  return [
    ...placed.filter(({ number }) => number === told).map((body) => ({ ...body, named: true })),
    ...placed.filter(({ number }) => number !== told),
  ];
}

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
  readonly globe: Pick<Globe, 'addLayer' | 'setCamera'>;
  readonly tell: Tell;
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
  const gone = roamer('asteroids', {
    tell: context.tell,
    change: (update) => {
      context.store.set(update);
    },
    setCamera: (camera) => {
      context.globe.setCamera(camera);
    },
    refresh: loading.refresh,
  });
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

  const found = (id: string | null, jdTT: number): Found | null =>
    foundIn(nearEarth.value() ?? [], load.value()?.asteroids ?? [], id, jdTT);

  function draw(state: ViewState): void {
    if (moment === null) return;
    const distance = smallBodyDistance(state);
    if (distance === 0) {
      if (drawn) belt.update(null);
      drawn = false;
      gone.keep(null);
      return;
    }
    load.want();
    const close = fadeAt(distance, inner);
    if (close > 0) nearEarth.want();
    // The bodies part loads the planets and shows the moment again when they arrive.
    const earth = context.ephemerides.planets()?.heliocentric('earth', moment);
    const data = load.value();
    if (earth === undefined || data === null) return;
    const placed = positions(data, moment, earth, distance);
    if (close > 0) placed.push(...nearEarthInView(nearEarth.value() ?? [], moment, earth, close));
    const told = gone.told();
    belt.update(toldFirst(placed, told));
    drawn = true;
    const shown = placed.some(({ number }) => number === told);
    gone.keep(shown ? (found(told, moment)?.card ?? null) : null);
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
      const body = found(id, moment);
      if (body !== null) gone.go(id, body.km, ranges[body.group][1] * EARTH_KM);
    },
  };
}
