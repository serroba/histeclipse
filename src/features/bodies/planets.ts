/**
 * The planets (#449): their theory, loaded with the sky view or when the space view zooms out
 * far enough or centres on one; their orbits around the Sun; where each is, and as an observer
 * sees it.
 */

import { gridBetween } from '../../astro/gridBetween';
import { keptPlanets } from '../../astro/keptMoments';
import type { Vector3 } from '../../astro/matrix';
import {
  ALL_PLANETS,
  loadPlanetEphemeris,
  PLANETS,
  type AnyPlanet,
  type PlanetEphemeris,
} from '../../astro/planets';
import type { Globe } from '../../globe/globe';
import { followed } from '../../globe/smallBodies';
import type { SkyPlanet } from '../../sky/skyScene';
import { PLANETS_SHOWN_BEYOND, type ViewState } from '../../state/viewState';
import type { JulianDay } from '../../time/julianDay';
import type { ZoomRail } from '../../ui/zoomRail';
import { elementAt } from '../../util/arrays';
import { createOrbitPaths } from './orbitPaths';
import { seenPlanet } from './seen';

type Triple = readonly [number, number, number];
export interface Planets {
  /** The planets' theory, once loaded. */
  readonly theory: () => PlanetEphemeris | null;
  /** Whether it has been asked for. */
  readonly asked: () => boolean;
  readonly load: () => Promise<PlanetEphemeris>;
  /** Whether the space view is far enough out, or close to a planet, to need them. */
  readonly wanted: (state: ViewState) => boolean;
  /** The orbits around the Sun: the zoom's guides far enough out, or the layer's in full. */
  readonly showOrbits: (state: ViewState, jdTT: number) => void;
  /** Each planet's place from Earth's centre, J2000 km, once the theory has loaded. */
  readonly positions: (
    jdTT: JulianDay,
  ) => Readonly<Record<AnyPlanet, readonly [number, number, number]>> | null;
  /** The naked-eye planets as an observer sees them. */
  readonly seen: (jdTT: JulianDay, sun: Vector3, observer: Vector3) => SkyPlanet[];
}

/** How strong the zoom's orbits are beside the layer's: lines to read by, not the subject. */
const GUIDE = 0.6;

export function createPlanets(context: {
  readonly base: string;
  readonly globe: Pick<Globe, 'setSaturnRings' | 'setOrbits'>;
  readonly zoomRail: Pick<ZoomRail, 'setOrbits'>;
  /** Show the moment again: the theory has loaded. */
  refresh(): void;
  /** The orbits were drawn, with the body in focus: the moons' are drawn with them. */
  orbitsDrawn(focus: string): void;
}): Planets {
  const { base, globe } = context;
  // The planets' theory loads with the sky view, or when the space view zooms out far enough to
  // show them, or centres on one.
  let planets: PlanetEphemeris | null = null;
  let planetsLoading: Promise<PlanetEphemeris> | null = null;
  function loadPlanets(): Promise<PlanetEphemeris> {
    planetsLoading ??= loadPlanetEphemeris().then((exact) => {
      // Each planet's last few moments kept: the bodies and the craft at them ask alike (#766).
      const theory = keptPlanets(exact);
      planets = theory;
      // Saturn's rings as measured (#336): Voyager's optical depths, Cassini's colour.
      globe.setSaturnRings(`${base}textures/planets/saturn-rings.png`);
      context.refresh();
      return theory;
    });
    return planetsLoading;
  }

  /** Whether the space view is far enough out, or close to a planet, to need them. */
  function wantPlanets(state: ViewState): boolean {
    if (state.mode !== 'globe') return false;
    return state.focus !== 'earth' && state.focus !== 'moon'
      ? true
      : state.camera.distance > PLANETS_SHOWN_BEYOND;
  }

  const paths = createOrbitPaths();
  let orbitsDrawn: 'zoom' | 'layer' | null = null;
  // The view last asked for, while its paths are still being worked out, a part a frame.
  let asked: readonly [ViewState, number] | null = null;
  function nextFrame(state: ViewState, jdTT: number): void {
    asked = [state, jdTT];
    requestAnimationFrame(() => {
      const latest = asked;
      asked = null;
      if (latest !== null) showOrbits(...latest);
    });
  }
  /**
   * The orbits around the Sun, where the view is far enough out: with the layer on, in full and
   * with every moon's; else the zoom's (#2245), fainter, to read the planets' places by.
   */
  function showOrbits(state: ViewState, jdTT: number): void {
    if (asked !== null) asked = [state, jdTT];
    const offered = wantPlanets(state) && state.ma === null;
    const strength = followed(state, 'orbits');
    context.zoomRail.setOrbits(offered, strength > 0);
    const theory = planets;
    if (!offered || strength === 0 || theory === null) {
      if (orbitsDrawn !== null) globe.setOrbits(null);
      orbitsDrawn = null;
      return;
    }
    const by = state.layers.has('orbits') ? 'layer' : 'zoom';
    // A frame is on its way, and works out the next part then.
    if (asked !== null) return;
    const finished = paths.advance(theory, jdTT);
    if (paths.due(jdTT)) nextFrame(state, jdTT);
    // Drawn together, once every one is ready.
    const all = paths.all();
    if (all === null) return;
    // The moons' orbits are drawn with the planets' (#335): too small to see where the zoom is.
    if (by === 'layer' && (finished || orbitsDrawn !== by)) context.orbitsDrawn(state.focus);
    orbitsDrawn = by;
    globe.setOrbits(
      all,
      by === 'layer' ? { strength: 1, moons: true } : { strength: GUIDE * strength, moons: false },
    );
  }

  // Each planet frame after frame on a grid of exact places (#783): hourly while time stands or
  // creeps, close to the series; a day or two apart while it plays days a second, where the
  // worst a planet strays is some 200 km for Mercury on its one-day grid, 40 for the rest.
  let framesOf: { theory: PlanetEphemeris; at: Record<AnyPlanet, (jd: number) => Triple> } | null =
    null;
  function planetPositions(
    jdTT: JulianDay,
  ): Readonly<Record<AnyPlanet, readonly [number, number, number]>> | null {
    if (planets === null) return null;
    const theory = planets;
    if (framesOf?.theory !== theory) {
      framesOf = {
        theory,
        at: Object.fromEntries(
          ALL_PLANETS.map((planet) => [
            planet,
            gridBetween(
              (jd) => theory.position(planet, jd as JulianDay),
              1 / 24,
              planet === 'mercury' ? 1 : 2,
            ),
          ]),
        ) as Record<AnyPlanet, (jd: number) => Triple>,
      };
    }
    const at = framesOf.at;
    return Object.fromEntries(ALL_PLANETS.map((planet) => [planet, at[planet](jdTT)])) as Record<
      AnyPlanet,
      Triple
    >;
  }
  // Planets from Earth's centre for the moment last shown: turning the view or moving the
  // observer reuses them rather than summing the series again.
  let planetCache: { jdTT: number; fromEarth: readonly Vector3[] } | null = null;
  function planetsSeen(jdTT: JulianDay, sun: Vector3, observer: Vector3): SkyPlanet[] {
    if (planets === null) return [];
    const theory = planets;
    if (planetCache?.jdTT !== jdTT) {
      planetCache = { jdTT, fromEarth: PLANETS.map((planet) => theory.apparent(planet, jdTT)) };
    }
    const cached = planetCache.fromEarth;
    return PLANETS.map((planet, index) =>
      seenPlanet(planet, elementAt(cached, index), sun, observer),
    );
  }

  return {
    theory: () => planets,
    asked: () => planetsLoading !== null,
    load: loadPlanets,
    wanted: wantPlanets,
    showOrbits,
    positions: planetPositions,
    seen: planetsSeen,
  };
}
