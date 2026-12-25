/**
 * The view's scale (#1914): where the camera is, beside when, so the rail, the timeline and the
 * header can offer what fits both. Pure: the page holds the scale it was in, for the margin.
 */

import { scaleAt, type Scale } from '../astro/distanceScale';
import type { Span } from '../deepTime/scale';
import type { ViewState } from './viewState';

/** Where and when the view is: what the page's parts offer things by. */
export interface ViewContext {
  readonly scale: Scale;
  readonly span: Span;
}

/**
 * The scale of `state`, with the body in focus `radius` Earth radii across its centre to its
 * surface, and the scale shown `before` (null at first).
 *
 * In the sky, at a telescope's site and standing on Earth facing the Moon, the reader is on the
 * ground. Standing on the Moon facing Earth, they see the two together; on a planet or its moon
 * facing Earth, Earth lies across the Solar System. Otherwise the camera's distance from the body
 * in focus says, a craft's view included, as its camera still keeps its distance from the body.
 */
export function scaleOf(state: ViewState, radius: number, before: Scale | null = null): Scale {
  if (state.mode === 'sky' || state.on?.kind === 'site') return 'surface';
  switch (state.view) {
    case 'moon-from-earth':
      return 'surface';
    case 'earth-from-moon':
    case 'earthrise':
      return 'local';
    case 'earth-from-here':
      return state.focus === 'moon' ? 'local' : 'solar';
    case 'free':
      return scaleAt(state.camera.distance, radius, before);
  }
}

/**
 * Whether the view from Earth is out among the stars, past the Solar System: where the zoom rail
 * offers the Galaxy's own (#2245). In to the black hole at its centre is out there too, however
 * near the camera then is.
 */
export function amongStars(state: ViewState): boolean {
  return state.centre !== null || scaleOf(state, 1) === 'galaxy';
}

/** Whether a layer drawn on `spans` and at `scales` draws in `context`. */
export function fitsContext(
  layer: { readonly spans: readonly Span[]; readonly scales: readonly Scale[] },
  context: ViewContext,
): boolean {
  return layer.spans.includes(context.span) && layer.scales.includes(context.scale);
}
