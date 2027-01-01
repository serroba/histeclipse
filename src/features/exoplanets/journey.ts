import type { StarTrack } from '../../ui/starArrival';
import type { NamedStar } from '../../data/starNames';
import type { FigureDepths } from '../../data/figureDepths';
import { visitField } from '../../data/starVisits';
import { starPoints, type NearbyStars, type StarPoints } from '../../data/nearbyStars';
import { starColor } from '../../sky/starColor';
import { systems, type System } from './catalogue';
import { flight } from './flight';
import { starSize, type StarSize } from './starSizes';

/** Two stars in one point of light: Alpha Centauri's second, by the Hipparcos number of its first. */
const SECOND = new Map([[71683, 71681]]);

/** Keep a stable object for the 3D model and the archive name for the evidence. */
function namedHosts(names: ReadonlyMap<number, string>) {
  const named = new Map<System, System>();
  for (const system of systems) {
    const name = names.get(system.hip);
    if (name !== undefined) named.set(system, { ...system, name });
  }
  return (system: System) => named.get(system) ?? system;
}

export function journey(
  host: HTMLElement,
  nearby: NearbyStars,
  namedStars: readonly NamedStar[],
  depths: FigureDepths | null,
  fromSky: boolean,
): {
  skyNames: Map<number, string>;
  points: StarPoints;
  display: (s: System) => System;
  stars: Pick<NearbyStars, 'stars'>;
  landmarks: Map<number, string>;
  stop: () => void;
  find: (id: string | undefined, name: string | undefined) => System | undefined;
  /** A named star's size, and that of the one it shares its point of light with. */
  sizes: (s: System) => readonly StarSize[];
  approach: (
    current: System | undefined,
    arrive: (space?: boolean) => void,
    track?: StarTrack,
  ) => void;
} {
  const { field: stars, names: named } = visitField(nearby, namedStars, depths);
  // Keep the catalogue name shown on a map marker when arriving from the Galaxy.
  const skyNames = new Map((fromSky ? named : []).map((star) => [star.hip, star.name]));
  const landmarks = new Map(named.map((star) => [star.index, star.name]));
  const points = starPoints(stars, starColor);
  const destinations = new Map(systems.map((s) => [s.hip, s]));
  for (const { hip, index, name: own, shown } of named) {
    const row = stars.stars[index];
    if (!row || destinations.has(hip)) continue;
    const name = fromSky ? own : (shown ?? own);
    const modelRadius = starSize(name, row).radius;
    destinations.set(hip, { hip, index, name, parallax: row[2], planets: [], modelRadius });
  }
  const display = namedHosts(skyNames);
  let closeFlight: (() => void) | undefined;
  function stop() {
    closeFlight?.();
    closeFlight = undefined;
  }
  return {
    skyNames,
    points,
    display,
    stars,
    landmarks,
    stop,
    find(id: string | undefined, name: string | undefined) {
      const s = destinations.get(Number(id));
      if (s && (s.planets.length || name === 'star' || name === 'sky')) return s;
      return undefined;
    },
    sizes: ({ hip }) =>
      named
        .filter((star) => star.hip === hip || star.hip === SECOND.get(hip))
        .flatMap(({ index, name }) => {
          const row = stars.stars[index];
          return row ? [starSize(name, row)] : [];
        }),
    approach(current: System | undefined, arrive: (space?: boolean) => void, track?: StarTrack) {
      if (!current) {
        arrive();
        return;
      }
      closeFlight = flight(
        host,
        points,
        landmarks,
        display(current),
        () => {
          arrive(true);
        },
        track,
      );
    },
  };
}
