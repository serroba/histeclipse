/**
 * The ruler (`zoomTrack.ts`) for a view in space with a camera of its own: a black hole's, a
 * planetary system's or a nebula's close-up. It stands at the side as the zoom rail does, the
 * thing looked at at the top, with the distance from it beside the knob in the same words and
 * units. Every such view has this one, never a ruler of its own.
 */

import { element } from './dom';
import { distanceMeaning, kilometresFrom, type TrackScale, type ZoomStop } from './railScale';
import { autoHideZoomLabels } from './zoomLabels';
import { createZoomTrack } from './zoomTrack';
import './zoomRail.css';

/** What one view measures, in whatever unit its camera goes by. */
export interface RulerView {
  readonly scale: TrackScale;
  /** How far a distance really is, in kilometres. */
  readonly kilometres: (distance: number) => number;
  /** "from the black hole": what it is measured from. */
  readonly from: string;
  /** What to say on a tap where the unit, kilometres, says nothing of itself. */
  readonly meaning?: (km: number) => string;
}

export interface ViewRuler {
  readonly node: HTMLElement;
  /** Measure another view: the same camera, gone to something else. */
  measure(view: RulerView): void;
  /** Say how far away the camera is. */
  say(distance: number): void;
}

/** A ruler even to the eye all the way: each tenth of it the same number of times nearer. */
export function evenTrack(
  nearest: number,
  farthest: number,
  stops: readonly ZoomStop[],
): TrackScale {
  const whole = Math.log(farthest / nearest);
  const within = (share: number) => Math.min(1, Math.max(0, share));
  return {
    stops,
    position: (distance) => within(Math.log(distance / nearest) / whole),
    distance: (position) => nearest * Math.exp(within(position) * whole),
  };
}

/** One press of + or −: a tenth of the ruler, as on the zoom rail. */
const STEP = 1 / 10;

/**
 * `field` is the picture it stands beside: on a phone its names show while that is touched. `go`
 * puts the camera at a distance, gliding there for a stop or a press.
 */
export function viewRuler(
  first: RulerView,
  field: HTMLElement,
  go: (distance: number, transition: 'glide' | 'instant') => void,
): ViewRuler {
  let view = first;
  let shown = NaN;
  const ruler = createZoomTrack(view.scale, view.scale.distance(1), {
    slide(distance) {
      go(distance, 'instant');
    },
    stop({ distance }) {
      go(distance, 'glide');
    },
    step(way) {
      const { position, distance } = view.scale;
      go(distance(position(shown) + way * STEP), 'glide');
    },
  });
  const node = element(
    'div',
    { class: 'zoom-rail', role: 'group', 'aria-label': 'Zoom' },
    element('div', { class: 'zoom-parts' }, ruler.zoomIn, ruler.track, ruler.zoomOut),
  );
  const names = autoHideZoomLabels(node, field);
  return {
    node,
    measure(next) {
      view = next;
      shown = NaN;
      ruler.setScale(next.scale);
    },
    say(distance) {
      if (distance === shown) return;
      shown = distance;
      const km = view.kilometres(distance);
      const full = kilometresFrom(km, view.from);
      ruler.show(distance, {
        full,
        beside: full.replace(` ${view.from}`, ''),
        meaning: distanceMeaning(full) ?? view.meaning?.(km) ?? null,
      });
      names(distance);
    },
  };
}
