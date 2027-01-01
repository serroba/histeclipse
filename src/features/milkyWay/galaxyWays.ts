/**
 * Where the Galaxy's cards and controls lead (`index.ts`): to a view of the Galaxy about Earth, in
 * to the stars round the Sun, home to the planets, and out to the Local Group.
 */

import { WEBB_GALAXIES } from '../../data/webbGalaxies';
import { GALAXY_VIEW, litAfter } from '../../state/slices/display';
import type { Matrix3 } from '../../astro/matrix';
import { withLayer, type GlobeCamera } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import { followLight } from './light/follow';
import { OUTER_START, webbCamera } from './outerLayer';
import { NEIGHBOURHOOD } from './systemMarkers';

/** The rail's Kuiper belt stop, in Earth radii: the planets' orbits in view. */
const SOLAR_SYSTEM = 3_750_000;

/**
 * Fly about Earth to a view of the Galaxy from wherever the camera is, with Earth as `turned`
 * gives it: back about Earth from a body beyond the Galaxy turned round (#2036), too.
 */
export function flier(
  context: FeatureContext<'camera' | 'cards'>,
  turned: () => Matrix3 | null,
): (camera: (turned: Matrix3) => GlobeCamera) => () => void {
  return (camera: (turned: Matrix3) => GlobeCamera) => () => {
    const now = turned();
    if (now === null) return;
    const to = camera(now);
    context.change((state) => ({
      ...state,
      ...GALAXY_VIEW,
      flare: null,
      constellation: state.constellation,
      cosmos: null,
      close: null,
      camera: to,
    }));
    context.camera.setCamera(to);
  };
}

/**
 * Out to the farthest galaxy with a measured distance, home far behind it. The view tells of it,
 * and lists the others measured (`distantNames.ts`).
 */
function farthestGalaxy(
  context: FeatureContext<'camera' | 'cards'>,
  turned: () => Matrix3 | null,
): () => void {
  return () => {
    const now = turned();
    const [farthest] = WEBB_GALAXIES;
    const camera = now === null ? null : webbCamera(farthest, window.innerWidth, now);
    if (camera === null) return;
    context.change(
      (state) => ({
        ...state,
        ...GALAXY_VIEW,
        cosmos: `webb-${farthest.id}`,
        ageGyr: null,
        cosmicScale: 'physical',
        galaxies: litAfter(state),
        close: null,
        camera,
      }),
      'step',
    );
    context.camera.setCamera(camera);
  };
}

/** To the survey of the cosmic web: its camera is the far view's own (`outerLayer.ts`). */
function cosmicWeb(context: FeatureContext<'cards'>): () => void {
  return () => {
    context.change((state) => ({
      ...state,
      ...GALAXY_VIEW,
      cosmos: 'desi',
      ageGyr: null,
      cosmicScale: 'physical',
      galaxies: litAfter(state),
    }));
  };
}

/** The ways out past the nearby galaxies. */
export function waysOut(
  context: FeatureContext<'camera' | 'cards'>,
  turned: () => Matrix3 | null,
): Readonly<Record<'distant' | 'light' | 'web', () => void>> {
  return {
    distant: farthestGalaxy(context, turned),
    light: followLight(context, turned),
    web: cosmicWeb(context),
  };
}

export function neighbourhood(context: FeatureContext<'camera' | 'cards'>): () => void {
  return () => {
    context.change((state) => {
      const camera = { ...state.camera, distance: NEIGHBOURHOOD };
      context.camera.setCamera(camera);
      return {
        ...state,
        camera,
        ma: null,
        focus: 'earth',
        on: null,
        view: 'free',
        galactic: null,
        centre: null,
        constellation: null,
        close: null,
      };
    }, 'step');
  };
}

export function solarSystem(context: FeatureContext<'camera' | 'cards'>): () => void {
  return () => {
    context.change((state) => {
      const to = { ...state.camera, distance: SOLAR_SYSTEM };
      context.camera.setCamera(to);
      return { ...state, ...GALAXY_VIEW, cosmos: null, close: null, camera: to };
    });
  };
}

/**
 * The way on from the Galaxy, to the Local Group: given to the zoom, which has it beside its −
 * until the view is among the galaxies (#2337), and returned for the panel's own.
 */
export function localGroup(context: FeatureContext<'camera' | 'cards' | 'zoomRail'>): () => void {
  const go = (): void => {
    context.change((state) => {
      const camera = { ...state.camera, distance: 1.6e16 };
      // Let the app release an attached viewpoint or another body before flying.
      queueMicrotask(() => {
        context.camera.setCamera(camera);
      });
      return {
        ...state,
        camera,
        ...GALAXY_VIEW,
        close: null,
        cosmos: null,
        layers: withLayer(state.layers, 'milkyWay', false),
      };
    });
  };
  context.zoomRail.setWayOut({
    label: 'Beyond the Milky Way',
    title: 'Out to the Local Group, including Andromeda',
    until: OUTER_START,
    go,
  });
  return go;
}
