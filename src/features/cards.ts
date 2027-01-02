/**
 * What a feature may ask of the page to tell of one thing (`Capabilities.cards`): a marker's card,
 * or, with nothing over the scene, the corner of the view.
 */

import type { Atlas } from '../atlas/index';
import type { LineageGroup } from '../data/lineages';
import type { GeoPoint } from '../state/viewState';
import type { MarkerCardContent } from '../ui/markerCard';
import type { FindJourney } from './findCrossings';
import type { Finds } from './findsTold';
import type { Tell } from '../ui/told/things';

export interface Cards {
  /** A journey can keep observations with its controls while the visitor explores. */
  readonly evidence?: (card: MarkerCardContent) => void;
  readonly atlas?: Atlas;
  readonly unfold?: (group: LineageGroup, genus: string, where: GeoPoint) => void;
  readonly branch?: (pick: string, group: LineageGroup, pbdb: number) => void;
  readonly cross?: (journey: FindJourney) => void;
  /** Life's finds: gone to, and told of in the corner of the view. */
  readonly finds: Finds;
  show(card: MarkerCardContent): void;
  open(): boolean;
  /** Tell of a thing in the corner of the view, with nothing over the scene. */
  readonly tell: Tell;
}
