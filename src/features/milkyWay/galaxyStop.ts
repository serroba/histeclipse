/**
 * The zoom rail's Milky Way stop, as the Galaxy has it (#2331): how far out its disc fills this
 * screen, and the way there, face on with the Sun below the centre. The free space is the
 * layout's (`shell/layout.ts`): it changes as the panels do on arriving, and when a phone is
 * turned, so the camera that arrived here follows the fit until the reader zooms for themself.
 * Turning the view by hand stays free: only the distance is kept.
 */

import type { Matrix3 } from '../../astro/matrix';
import { focusOf } from '../../globe/focus';
import { MILKY_WAY_DISTANCE, type GlobeCamera, type ViewState } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import { sunInModel } from './galaxyPlacement';
import { faceOn, fittedDistance } from './galaxyViews';

/** A fit this near the last is the same: a pixel of a panel is not worth a move. */
const SAME = 0.005;
/** A camera this near the stop's distance has arrived. */
const ARRIVED = 0.01;
/** How long an arrival may take before it counts as given up, ms: the glide is 1.2 s. */
const GIVEN_UP_MS = 4000;
/** A camera this much farther from the stop than it was is leaving, not arriving. */
const LEAVING = 0.02;

/** The free space's size, px, from the layout's own variables on `globe`'s page. */
function freeSpace(globe: HTMLElement): {
  readonly view: { readonly width: number; readonly height: number };
  readonly free: { readonly width: number; readonly height: number };
} {
  const style = getComputedStyle(globe);
  const px = (name: string): number => Number.parseFloat(style.getPropertyValue(name)) || 0;
  const view = { width: globe.clientWidth, height: globe.clientHeight };
  return {
    view,
    free: {
      width: view.width - px('--free-left'),
      height: view.height - px('--free-top') - px('--free-bottom'),
    },
  };
}

export interface GalaxyStopView {
  /** The face-on view from the stop, for Earth turned so. */
  readonly faceOn: (turned: Matrix3) => GlobeCamera;
  /** The camera is on its way to the stop: keep it fitted once there. */
  readonly keep: () => void;
  /** The reader is off to another view: leave the camera to its flight there. */
  readonly leave: () => void;
}

/** Whether `state` is of somewhere other than the whole Galaxy, `fitted` Earth radii out: a body, a
 * galaxy beyond ours, or a place well within it. On the way out from Earth, before the camera has
 * `landed`, it is still near, and that is not leaving. */
function elsewhere(state: ViewState, fitted: number, landed: boolean): boolean {
  return (
    focusOf(state) !== 'earth' ||
    state.cosmos !== null ||
    (landed && state.camera.distance < fitted / 3)
  );
}

/**
 * Tell the rail where the stop is, and keep it told. `now` gives the view shown and Earth's
 * turn at its moment, null before the first.
 */
export function galaxyStop(
  context: FeatureContext<'camera' | 'zoomRail'>,
  now: () => { readonly state: ViewState; readonly turned: Matrix3 } | null,
  page: Document = document,
): GalaxyStopView {
  let fitted = MILKY_WAY_DISTANCE;
  // The arrival the camera is kept to: its distance, whether it got there, since when, and how
  // far off it last was, as a share of the distance.
  let kept: { distance: number; landed: boolean; since: number; off: number } | null = null;
  const view = (turned: Matrix3): GlobeCamera =>
    faceOn(turned, fitted, sunInModel(now()?.state.ma ?? 0));
  const keep = (): void => {
    kept = { distance: fitted, landed: false, since: performance.now(), off: Infinity };
  };
  function arrive(): boolean {
    const at = now();
    // Round another body, or on a craft, the stop zooms out as any other does.
    if (at?.state.view !== 'free' || focusOf(at.state) !== 'earth') return false;
    keep();
    // This stop turns the globe as well as zooming. Back should recover the previous bearing.
    const camera = view(at.turned);
    context.change((state) => ({ ...state, camera }), 'step');
    context.camera.setCamera(camera);
    return true;
  }
  /** Whether the reader has gone elsewhere, by the state as it is now and not as last drawn
   * (`now`): there a camera that has just arrived is still on its way. */
  function gone(landed: boolean): boolean {
    let away = false;
    context.change((state) => {
      away = elsewhere(state, fitted, landed);
      return state;
    });
    return away;
  }
  function tell(): void {
    context.zoomRail.setGalaxyStop({ distance: fitted, arrive });
  }
  function fit(): void {
    const globe = page.querySelector<HTMLElement>('[data-testid="globe"]');
    if (globe === null) return;
    const { view: size, free } = freeSpace(globe);
    const next = fittedDistance(size, free);
    if (Math.abs(next / fitted - 1) < SAME) return;
    fitted = next;
    tell();
    if (kept === null) return;
    // A visit can change the space under the globe before its flight lands.
    // Do not queue another overview zoom behind the new destination.
    if (now() === null || gone(kept.landed)) {
      kept = null;
      return;
    }
    keep();
    context.camera.zoomTo(fitted);
  }
  context.camera.onCameraChange(({ distance }, focus) => {
    if (kept === null) return;
    const off = Math.abs(distance / kept.distance - 1);
    // Sent elsewhere while a new fit was still on its way: the camera moves off, not nearer.
    const leaving = off > kept.off + LEAVING;
    kept.off = off;
    if (focus === 'earth' && off < ARRIVED) kept.landed = true;
    // Zoomed away by hand, gone to something else, or never arrived.
    else if (
      kept.landed ||
      leaving ||
      focus !== 'earth' ||
      performance.now() - kept.since > GIVEN_UP_MS
    )
      kept = null;
  });
  page.addEventListener('free-space', fit);
  tell();
  fit();
  return {
    faceOn: view,
    keep,
    leave: () => {
      kept = null;
    },
  };
}
