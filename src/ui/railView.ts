/** What the zoom rail shows for the view (#474). */

import { focusOf, isPoint } from '../globe/focus';
import { nearestDistance, type ViewState } from '../state/viewState';
import type { RailView } from './zoomRail';

/**
 * On the globe looked at freely, in the years: the body in focus and how far out. With an
 * eclipse open its own player runs the time, and in deep time the bodies rest, so the rail
 * makes way. It comes down as near as the device lets the camera: nearest over Earth where the
 * graphics take on its tiles (`tiled`). Round a point in space, a black hole or another galaxy,
 * the layer that holds it says what there is to measure (`ZoomRail.setPoint`). On a craft (#796)
 * its stops, from a body out to the planets, say nothing of a few metres: it offers only the way
 * back to the body; pinch and wheel still zoom.
 */
export function railView(state: ViewState, tiled: boolean): RailView | null {
  if (state.mode !== 'globe' || state.view !== 'free' || state.ma !== null) return null;
  const { focus } = state;
  const view = {
    body: focus,
    distance: state.camera.distance,
    near: nearestDistance(focus, tiled),
  };
  if (state.on !== null) return { ...view, away: true };
  return isPoint(focusOf(state)) ? { ...view, held: true } : view;
}
