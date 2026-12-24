/**
 * The room the page leaves the halo, frame by frame (#2076, #2186): the screen between the panels
 * as the camera sees it, how far the halo reaches in it, and how far back the camera would have
 * to stand. The sums are in `haloFit.ts`.
 */

import type { Vector3 } from 'three';

import type { LayerCore } from '../../globe/layerHost';
import { haloProfile, reachToFit, stepBack, type HaloProfile, type Screen } from './haloFit';
import type { HaloInput } from './haloLayer';
import type { EarthAnchor } from './pieces';

/** Pixels a panel takes of the page's `edge`, as the page's layout says; none if it does not. */
function taken(container: HTMLElement, edge: 'top' | 'bottom'): number {
  const app = container.closest<HTMLElement>('#app');
  return parseFloat(app?.style.getPropertyValue(`--free-${edge}`) ?? '') || 0;
}

/**
 * The screen as the halo sees it: its size, how many pixels an Earth radius is across, and the
 * room over and under the Earth's centre, which the page keeps between its panels. Null before
 * the page is laid out, as on a first frame.
 */
function screenOf(host: LayerCore, anchor: EarthAnchor, centre: Vector3): Screen | null {
  const width = host.container.clientWidth;
  const height = host.container.clientHeight;
  const distance = host.camera.position.distanceTo(anchor.centre(centre));
  const halfView = Math.tan((host.camera.fov * Math.PI) / 360);
  const perRadius = (anchor.radius() / Math.max(distance * halfView, 1e-9)) * (height / 2);
  const middle = ((1 - centre.project(host.camera).y) / 2) * height;
  if (!Number.isFinite(middle) || !Number.isFinite(perRadius)) return null;
  return {
    width,
    height,
    perRadius,
    above: middle - taken(host.container, 'top'),
    below: height - taken(host.container, 'bottom') - middle,
  };
}

/** How far back to stand, worked out again only when the screen or what has to fit changes. */
function standKeeper(): (screen: Screen, profile: HaloProfile) => number {
  let key = '';
  let of: HaloProfile | null = null;
  let times = 1;
  return (screen, profile) => {
    const { width, height, perRadius, above = 0, below = 0 } = screen;
    const now = [width, height, perRadius, above, below].map(Math.round).join();
    if (now !== key || profile !== of) {
      [key, of] = [now, profile];
      times = stepBack(screen, profile);
    }
    return times;
  };
}

/** What has to fit on the screen, worked out again only when the record, paths or turn change. */
type Fitted = Pick<HaloInput, 'extraction' | 'paths'>;

function profileKeeper(): (input: Fitted, tall: boolean) => HaloProfile {
  let kept: { readonly of: Fitted; readonly tall: boolean; readonly is: HaloProfile } | null = null;
  return (input, tall) => {
    if (
      kept?.of.extraction !== input.extraction ||
      kept.of.paths !== input.paths ||
      kept.tall !== tall
    ) {
      kept = { of: input, tall, is: haloProfile(input.extraction, input.paths, tall) };
    }
    return kept.is;
  };
}

/** How the halo is laid out in the room there is; null before the page is laid out. */
export function haloRoom(
  host: LayerCore,
  anchor: EarthAnchor,
): (
  input: HaloInput,
  centre: Vector3,
) => { readonly tall: boolean; readonly reach: number } | null {
  const profileOf = profileKeeper();
  const standOf = standKeeper();
  return (input, centre) => {
    const screen = screenOf(host, anchor, centre);
    if (screen === null) return null;
    const tall = screen.height > screen.width;
    const profile = profileOf(input, tall);
    if (input.stand !== undefined) {
      const { from, tell } = input.stand;
      const radii = host.camera.position.distanceTo(anchor.centre(centre)) / anchor.radius();
      tell(standOf({ ...screen, perRadius: (screen.perRadius * radii) / from }, profile));
    }
    return { tall, reach: reachToFit(screen, profile) };
  };
}
