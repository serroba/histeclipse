import { TODAY } from '../../astro/expansion';
import type { Matrix3 } from '../../astro/matrix';
import { focusOf } from '../../globe/focus';
import { cameraFromPosition } from '../../globe/geo';
import type { LayerFactory, LayerHost } from '../../globe/layerHost';
import type { ViewState } from '../../state/viewState';
import { GALAXY_VIEW, isGalaxyView } from '../../state/slices/display';
import type { FeatureContext } from '../feature';
import { cameraAlong } from './galaxyViews';
import type { outerSpace } from './outerSpace';

export type SpaceContext = FeatureContext<'cards' | 'camera'>;
interface Input {
  state: ViewState;
  available: boolean;
  turned: Matrix3;
}
const START = 5e14;
export const SURVEY = 1.4e18;

/** Orbit controls move the physical camera between state updates. Register once on the
 * existing frame loop, loading neither the catalogue nor the controls at Earth scale. */
export function outerLayer(context: SpaceContext): LayerFactory<Input> {
  return (host) => {
    let current: Input | undefined;
    let scene: ReturnType<typeof outerSpace> | undefined;
    let status: 'idle' | 'loading' | 'ready' | 'failed' = 'idle';
    const reach = () => (current?.available === true ? host.camera.position.length() : 0);
    let arrived = false;
    const select = selection(host, context);
    async function load() {
      status = 'loading';
      try {
        const { outerSpace } = await import('./outerSpace');
        // The user may already be back at Earth, or have left the globe entirely.
        if (reach() <= START) {
          status = 'idle';
          return;
        }
        scene = outerSpace(host, context, select);
        status = 'ready';
        host.requestRender();
      } catch {
        if (reach() <= START) {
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
      let key = state.cosmos;
      if (isGalaxyView(key)) {
        const inRange =
          key?.startsWith('desi') === true
            ? distance > SURVEY
            : distance > START && distance <= SURVEY;
        if (inRange) arrived = true;
        else if (arrived) {
          arrived = false;
          key = null;
          select(null);
        }
      }
      if (distance <= START) {
        // Retry on a fresh visit, never on each frame of the same failed one.
        if (status === 'failed') status = 'idle';
        scene?.hide();
        return;
      }
      if (status === 'idle') void load();
      scene?.draw(distance, key, turned, state.ageGyr ?? TODAY);
    });
    return {
      update(input) {
        const key = input.state.cosmos;
        const previous = current?.available === true ? current.state.cosmos : undefined;
        const leavingView =
          current !== undefined &&
          (current.state.view !== 'free' || focusOf(current.state) !== 'earth');
        // The universe's clock moves space with no camera move: paint it again (#1950).
        if (current && current.state.ageGyr !== input.state.ageGyr) host.requestRender();
        current = input;
        if (!input.available || previous === key) return;
        arrived = false;
        if (leavingView) {
          // The app releases attached viewpoints and changes focus after updating the layers.
          queueMicrotask(() => {
            if (current === input) enter(host, context, input);
          });
        } else enter(host, context, input);
      },
      dispose() {
        current = undefined;
        scene?.dispose();
      },
    };
  };
}

function enter(host: LayerHost, context: SpaceContext, input: Input) {
  const key = input.state.cosmos;
  // Legacy links have a terrestrial camera. Explicit outer cameras retain their angle.
  if (key?.startsWith('desi') === true && input.state.camera.distance <= SURVEY) {
    context.camera.setCamera(
      cameraAlong(
        host.container.clientWidth < 740 ? [0.18, 0, 1] : [0, 0.28, 1],
        22_250_000_000,
        input.turned,
      ),
    );
  } else if (key?.startsWith('galaxy-') === true && input.state.camera.distance <= START) {
    context.camera.setCamera({ ...input.state.camera, distance: 1.6e16 });
  }
}

/** A selection reached from a planetary orbit gets an Earth-relative URL. The two
 * centres are indistinguishable at this distance. Preserve the physical viewpoint. */
function selection(host: LayerHost, context: SpaceContext) {
  return (cosmos: string | null) => {
    const change = { cosmos, ageGyr: null, cosmicScale: 'physical' as const };
    if (host.focus() !== 'earth' && host.camera.position.length() > START) {
      const { x, y, z } = host.camera.position;
      const camera = cameraFromPosition([x, y, z]);
      context.change((s) => ({ ...s, ...GALAXY_VIEW, ...change, camera }));
      context.camera.setCamera(camera, 'instant');
    } else context.change((s) => ({ ...s, ...change }));
  };
}
