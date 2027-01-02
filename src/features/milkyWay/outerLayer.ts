import { webbTarget, type WebbGalaxy } from '../../data/webbGalaxies';
import { surveyVisit } from '../../data/observedFields';
import { DISTANT_POSITIONS } from './distantPositions';
import { TODAY } from '../../astro/expansion';
import type { Matrix3 } from '../../astro/matrix';
import { closeFocus, focusOf } from '../../globe/focus';
import { cameraFromPosition } from '../../globe/geo';
import { needing } from '../../globe/layerCapabilities';
import type { LayerFactory, LayerHost } from '../../globe/layerHost';
import { Vector3 } from 'three';
import { DEFAULT_CAMERA, type GlobeCamera, type ViewState } from '../../state/viewState';
import { closeKey, followsLight, GALAXY_VIEW } from '../../state/slices/display';
import type { FeatureContext } from '../feature';
import { famousByKey, famousDistanceMly, famousTarget } from './famousObjects';
import { closeNearest, closeTarget } from './closeTargets';
import { cameraAlong, closeCamera, targetCamera, targetKm } from './galaxyViews';
import { lightCamera } from './light/lightCamera';
import type { outerSpace, SpaceGoes } from './outerSpace';

export type SpaceContext = FeatureContext<'cards' | 'camera' | 'zoomRail'>;
interface Input {
  state: ViewState;
  available: boolean;
  turned: Matrix3;
}
/** From here out, in Earth radii, the view is of the galaxies round ours. */
export const OUTER_START = 5e14;
export const SURVEY = 1.4e18;

/** Whether a selection's view still shows it, from `distance` Earth radii out. */
function inRange(key: string | null, distance: number): boolean {
  if (key?.startsWith('desi') === true || webbTarget(key) || followsLight(key))
    return distance > SURVEY;
  // A famous object is billions of light-years out: any view beyond the Galaxy shows it (#1938).
  if (key?.startsWith('famous-') === true) return distance > OUTER_START;
  return distance > OUTER_START && distance <= SURVEY;
}

/** Whether the universe's clock shows something else: its age, how the galaxies are lit, a stage
 * before the oldest light, or how space is drawn. */
function clockMoved(was: ViewState, now: ViewState): boolean {
  return (
    was.ageGyr !== now.ageGyr ||
    was.galaxies !== now.galaxies ||
    was.epoch !== now.epoch ||
    was.cosmicScale !== now.cosmicScale
  );
}

/** Orbit controls move the physical camera between state updates. Register once on the
 * existing frame loop, loading neither the catalogue nor the controls at Earth scale. */
/** One frame of the scene: in a close-up of the selection, its card says how each part of it is
 * known (#2037). */
function drawScene(
  scene: ReturnType<typeof outerSpace> | undefined,
  state: ViewState,
  { distance, key, turned }: { distance: number; key: string | null; turned: Matrix3 },
): void {
  const closeUp = state.close !== null && closeKey(state.close) === key;
  const observed = state.galaxies === 'observed';
  const age = state.ageGyr ?? TODAY;
  const flown = state.wave !== null;
  scene?.draw(distance, key, turned, age, observed, closeUp, flown, state.cosmicScale);
  scene?.before(state.epoch);
}

type OuterLayer = LayerFactory<Input, 'holdPoint'>;

export function outerLayer(context: SpaceContext, compare: SpaceGoes['compare']): OuterLayer {
  return needing(['holdPoint'], (host) => {
    let current: Input | undefined;
    let scene: ReturnType<typeof outerSpace> | undefined;
    let status: 'idle' | 'loading' | 'ready' | 'failed' = 'idle';
    const reach = () => (current?.available === true ? host.camera.position.length() : 0);
    let arrived = false;
    const select = selection(host, context, () => current?.state);
    async function load() {
      status = 'loading';
      try {
        const { outerSpace } = await import('./outerSpace');
        // The user may already be back at Earth, or have left the globe entirely.
        if (reach() <= OUTER_START) {
          status = 'idle';
          return;
        }
        scene = outerSpace(host, context, { select, compare });
        status = 'ready';
        host.requestRender();
      } catch {
        if (reach() <= OUTER_START) {
          status = 'idle';
          return;
        }
        status = 'failed';
        context.notify(
          'Could not load nearby galaxies. Zoom in to the Milky Way, then back out to retry.',
        );
      }
    }
    host.afterRender(() => {
      if (!current) return;
      const { state, turned } = current;
      const distance = reach();
      const visit = surveyVisit(state.cosmos);
      let key = visit ? 'famous-' + visit : state.cosmos;
      if (key !== null) {
        if (inRange(key, distance)) arrived = true;
        // A flight to a close-up can pass near Earth before reaching the galaxy.
        // Keep the target through that crossing. Zooming out to the survey still leaves it.
        else if (arrived && (state.close === null || distance > OUTER_START)) {
          arrived = false;
          key = null;
          select(null);
        }
      }
      if (distance <= OUTER_START) {
        // Retry on a fresh visit, never on each frame of the same failed one.
        if (status === 'failed') status = 'idle';
        scene?.hide();
        return;
      }
      if (status === 'idle') void load();
      drawScene(scene, state, { distance, key, turned });
    });
    return {
      update(input) {
        holdClose(host, context, input);
        const key = input.state.cosmos;
        const previous = current?.available === true ? current.state.cosmos : undefined;
        const leavingView =
          current !== undefined &&
          (current.state.view !== 'free' || focusOf(current.state) !== 'earth');
        // The universe's clock moves space with no camera move: paint it again (#1950).
        if (current && clockMoved(current.state, input.state)) host.requestRender();
        current = input;
        if (!input.available || previous === key) return;
        arrived = false;
        // The app releases attached viewpoints and changes focus after updating the layers; and a
        // link opened in the page (a search's, #1938) sets its own camera after them: a famous
        // object's flight out goes after that, and a light's.
        const linked = previous === undefined;
        if (leavingView || key?.startsWith('famous-') === true || followsLight(key)) {
          queueMicrotask(() => {
            if (current === input) enter(host, context, input, linked);
          });
        } else enter(host, context, input, linked);
      },
      dispose() {
        current = undefined;
        letGo(host);
        scene?.dispose();
      },
    };
  });
}

/**
 * Hold the body beyond the Galaxy gone to where it is in the scene, for the camera to turn round
 * (#2036); or none. A close-up of a body not known, or too near to turn round, is let go of.
 */
function holdClose(host: LayerHost<'holdPoint'>, context: SpaceContext, input: Input): void {
  const close = input.available ? input.state.close : null;
  const target = close === null ? undefined : closeTarget(close);
  const toScene = host.spaceToScene();
  if (close === null || target === undefined || toScene === null) {
    letGo(host);
    if (close !== null && target === undefined) {
      queueMicrotask(() => {
        context.change((state) => (state.close === close ? { ...state, close: null } : state));
      });
    }
    return;
  }
  const focus = closeFocus(close);
  host.holdPoint(focus === 'heart' ? 'close' : 'heart', null);
  const at = new Vector3(...toScene(targetKm(target)));
  host.holdPoint(focus, at, closeNearest(close, target));
}

/** Hold no body beyond the Galaxy. */
function letGo(host: LayerHost<'holdPoint'>): void {
  host.holdPoint('heart', null);
  host.holdPoint('close', null);
}

/** Whether a link may come back to where the camera was round the body gone to: M51's disc, and
 * the whole way in to M87's heart. */
function orbited({ cosmos, close }: ViewState): boolean {
  return cosmos === 'galaxy-m51' || (close !== null && closeFocus(close) === 'heart');
}

/** A link to a close-up (#2036): gone to, if it has no camera of its own. Whether it was one. */
function enterClose(host: LayerHost, context: SpaceContext, input: Input): boolean {
  const close = input.state.close === null ? undefined : closeTarget(input.state.close);
  if (close === undefined) return false;
  // A saved camera orbiting the galaxy is much closer than OUTER_START, which measures Earth
  // distances.
  if (
    input.state.camera.distance <= OUTER_START &&
    (!orbited(input.state) || input.state.camera.distance === DEFAULT_CAMERA.distance)
  )
    context.camera.setCamera(closeCamera(host.container.clientWidth, close));
  return true;
}

/** From just beyond one of Webb's distant galaxies, looking back past it to home. */
export function webbCamera(
  item: WebbGalaxy,
  width: number,
  turned: Input['turned'],
): GlobeCamera | null {
  const point = DISTANT_POSITIONS[item.id];
  if (!point) return null;
  const distanceMly = famousDistanceMly(item);
  return targetCamera(width, { ...point, distanceMly, standOff: distanceMly / 3 }, turned);
}

/** One of Webb's distant galaxies selected: framed. Whether it was one. */
function enterWebb(host: LayerHost, context: SpaceContext, { state, turned }: Input): boolean {
  const item = webbTarget(state.cosmos);
  if (item === undefined) return false;
  const camera = webbCamera(item, host.container.clientWidth, turned);
  // Its flight is the asker's where the view is to end there already (`farthestGalaxy`). The
  // universe's story goes straight to it, from a sky of its own.
  if (camera && camera.distance !== state.camera.distance)
    context.camera.setCamera(camera, 'instant');
  return true;
}

/** From here out, Earth radii, the whole way light comes to us is in view. */
const WHOLE = 1.2e20;

/** A light to follow: from beside its path. A link keeps the view it was made in. Whether it was
 * one. */
function enterLight(context: SpaceContext, { state, turned }: Input, linked: boolean): boolean {
  if (state.cosmos === null || !followsLight(state.cosmos)) return false;
  if (state.camera.distance <= (linked ? SURVEY : WHOLE))
    context.camera.setCamera(lightCamera(state.cosmos, turned));
  return true;
}

function enter(host: LayerHost, context: SpaceContext, input: Input, linked: boolean) {
  if (enterClose(host, context, input) || enterWebb(host, context, input)) return;
  if (enterLight(context, input, linked)) return;
  const key = input.state.cosmos;
  const visit = surveyVisit(key);
  if (visit) {
    const field = famousByKey('famous-' + visit);
    if (field)
      context.camera.setCamera(
        targetCamera(host.container.clientWidth, famousTarget(field), input.turned),
        'instant',
      );
    return;
  }
  // Legacy links have a terrestrial camera. Explicit outer cameras retain their angle.
  if (key?.startsWith('desi') === true && input.state.camera.distance <= SURVEY) {
    context.camera.setCamera(
      cameraAlong(
        host.container.clientWidth < 740 ? [0.18, 0, 1] : [0, 0.28, 1],
        22_250_000_000,
        input.turned,
      ),
    );
  } else if (key?.startsWith('galaxy-') === true && input.state.camera.distance <= OUTER_START) {
    context.camera.setCamera({ ...input.state.camera, distance: 1.6e16 });
  } else if (input.state.camera.distance <= OUTER_START) {
    // A link to a famous object alone, with no camera of its own, goes out to it (#1938).
    const item = famousByKey(key);
    if (item)
      context.camera.setCamera(
        targetCamera(host.container.clientWidth, famousTarget(item), input.turned),
      );
  }
}

/** A selection reached from a planetary orbit, or leaving a body beyond the Galaxy turned round
 * (#2036), gets an Earth-relative URL. The two centres are indistinguishable at this distance.
 * Preserve the physical viewpoint. */
function selection(host: LayerHost, context: SpaceContext, shown: () => ViewState | undefined) {
  return (cosmos: string | null) => {
    // Another body picked, or none, leaves the close-up; the same one keeps it.
    const was = shown()?.close ?? null;
    const close = was !== null && closeKey(was) === cosmos ? was : null;
    // The galaxies lit for a light followed are as they formed again once it is left.
    const lit = followsLight(shown()?.cosmos ?? null) ? { galaxies: 'formed' as const } : {};
    const change = { cosmos, ageGyr: null, cosmicScale: 'physical' as const, close, ...lit };
    const away = host.focus() !== 'earth' || (was !== null && close === null);
    if (away && host.camera.position.length() > OUTER_START) {
      const { x, y, z } = host.camera.position;
      const camera = cameraFromPosition([x, y, z]);
      context.change((s) => ({ ...s, ...GALAXY_VIEW, ...change, camera }));
      context.camera.setCamera(camera, 'instant');
    } else context.change((s) => ({ ...s, ...change }));
  };
}
