import type { TopicId } from './topics';
import type { ClimateSelection } from '../../state/slices/climate';

/** What the panel shows, at the bar's year (#2182): the panel keeps no year of its own. */
export interface ClimateShown extends ClimateSelection {
  readonly year: number;
}

/** A choice made in the panel. A year in it moves the bar. */
export type Change = (patch: Partial<ClimateShown> & { readonly topic?: TopicId }) => void;
