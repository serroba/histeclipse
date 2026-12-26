/**
 * A layer as the reader is offered it (#380): its id, its name, what it shows, the spans of time
 * it draws on and how far its data reaches. Each layer has a file of its own here, below the
 * view's state, so the URL, the Layers panel and the search read one description; how it is
 * drawn is its feature's, in `src/features`.
 */

import type { Scale } from '../astro/distanceScale';
import type { BoundaryId } from '../data/planetaryBoundaries';
import type { Span } from '../deepTime/scale';
import type { WhyId } from '../sources/registry';

/** The times a layer's data covers (#751). */
export interface Coverage {
  readonly years?: readonly [number, number];
  readonly oldestMa?: number;
  readonly gaps?: readonly number[];
}

export interface LayerEntry<Id extends string = string> {
  readonly id: Id;
  readonly label: string;
  /** One plain line for the Layers panel (#950): what it shows, without the sources. */
  readonly summary: string;
  readonly about: string;
  /** The spans of time it draws on. */
  readonly spans: readonly Span[];
  /**
   * The scales of distance it draws at (#1914): Earth's own layers close to it, the Solar
   * System's across it, the Galaxy's out there.
   */
  readonly scales: readonly Scale[];
  /** How far its data reaches, said where it draws nothing. */
  readonly reach: string;
  /** Where going to its span lands, when somewhere is better than the span's present end. */
  readonly arrive?: { readonly ma: number; readonly label: string };
  /**
   * The times its data covers within its spans (#751), as its files reach: astronomical years in
   * the years, the oldest million years ago it reaches in deep time, and years it has none for.
   * Absent where the layer covers all of its spans.
   */
  readonly covers?: Coverage;
  /** A list of its own to find its things in (#850): its chip opens it. */
  readonly list?: true;
  /**
   * A story of life (#2246), told through deep time from a start of its own: it is offered on
   * Life's Stories shelf, not in the Layers panel or on the zoom rail.
   */
  readonly story?: true;
  /**
   * What its button on the zoom rail is called (#2245), for a layer of the scale zoomed out to: it
   * is offered there, once the view is out at that scale, not in the Layers panel.
   */
  readonly zoom?: string;
  /**
   * What it says of a place is said in About here (#2245), and it draws nothing on the globe:
   * turned on, it opens About here, and it is not in the Layers panel or on the zoom rail.
   */
  readonly here?: true;
  /**
   * A subject with a button of its own in the header (#2245), whose sheet opens it beside the
   * globe: it is not in the Layers panel or on the zoom rail.
   */
  readonly header?: true;
  /**
   * A curve through time (#2245), drawn along the time bar: Curves there turns it on, not the
   * Layers panel or the zoom rail.
   */
  readonly curve?: true;
  /**
   * What explains a curve (#2245), offered on that curve's own strip: it is not in the Layers
   * panel or on the zoom rail.
   */
  readonly explains?: string;
  /**
   * Of the years after today (#2286): opened from the time bar once it is past today, not turned
   * on in the Layers panel or on the zoom rail. Layers keeps a signpost to it.
   */
  readonly ahead?: true;
  /**
   * Drawn by the zoom (#2245), as the asteroids are: whether on or not, it fades in and out with
   * the camera's distance, in Earth radii, and is not in the Layers panel or on the zoom rail.
   * Turned on, by a link, Explore or Search, it draws at any distance.
   */
  readonly follows?: {
    /** Where it starts to show, shows in full, starts to fade and is gone. */
    readonly range: readonly [start: number, full: number, fade: number, end: number];
    /** Where opening it goes, from a view it does not show in full in. */
    readonly open: number;
  };
  /**
   * Its icon beside its name: path data in the site's style, a 24-unit box drawn in 1.7 strokes
   * (see `ui/icons`).
   */
  readonly icon: readonly string[];
  /**
   * The planetary boundary (#434) whose pressure or effects it draws, if any: its row in the
   * Layers panel names the boundary, and the boundary's wedge offers this layer.
   */
  readonly boundary?: BoundaryId;
  /** Where it comes from: its why in the sources registry. */
  readonly why: WhyId;
}

/** A layer's entry, its id kept as written: the ids together are the `Layer` type. */
export function layer<const Id extends string>(entry: LayerEntry<Id>): LayerEntry<Id> {
  return entry;
}
