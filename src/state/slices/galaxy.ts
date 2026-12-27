/**
 * What the whole Galaxy names on a phone (#2322): part of how things are shown (`display.ts`).
 * In a link, `topic` is the kind of thing: `black-holes`, `nebulae`, `arms`, `planets` or `stars`
 * (#2333). Absent
 * names the Sun and Sagittarius A* alone. A wide screen names every kind at once, whatever it says.
 */

import { choiceOrNull, type Params } from '../slice';

/** The kinds of thing in the Galaxy a phone names one at a time. */
export const GALAXY_TOPICS = ['black-holes', 'nebulae', 'arms', 'planets', 'stars'] as const;
export type GalaxyTopic = (typeof GALAXY_TOPICS)[number];

export interface GalaxyState {
  /** The kind named in the whole Galaxy on a phone; null for the Sun and the centre alone. */
  readonly topic: GalaxyTopic | null;
}

export const GALAXY_DEFAULTS: GalaxyState = { topic: null };

export const GALAXY_PARAMS: Params<GalaxyState> = { topic: choiceOrNull('topic', GALAXY_TOPICS) };
