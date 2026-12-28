/**
 * What the whole Galaxy names (#2322), and what its colours say (#2339): part of how things are
 * shown (`display.ts`).
 * In a link, `topic` is the kind of thing: `black-holes`, `nebulae`, `arms`, `planets` or `stars`
 * (#2333). Absent
 * names the Sun and Sagittarius A* alone. A phone opens the topic in its drawer, a wide screen in
 * the Galaxy's side panel (#2343).
 * `colour=known` colours the Galaxy by how we know it: the stars measured one by one keep their
 * colour and the model is grey. Absent, colour is starlight.
 * `lit` is a kind of star picked from the chart of the measured stars (#2341): `sun-like`,
 * `orange-giants`, `hot-blue` or `red-dwarfs`. Its stars are lit in space and the rest dimmed.
 */

import { choice, choiceOrNull, type Params } from '../slice';

/** The kinds of thing in the Galaxy, named one at a time. */
export const GALAXY_TOPICS = ['black-holes', 'nebulae', 'arms', 'planets', 'stars'] as const;
export type GalaxyTopic = (typeof GALAXY_TOPICS)[number];

/** What colour says in the Galaxy: its starlight, or how each part of it is known. */
export const COLOUR_BYS = ['light', 'known'] as const;
export type ColourBy = (typeof COLOUR_BYS)[number];

/** The kinds of star the chart of the measured stars has a button for (#2341). */
export const STAR_KINDS = ['sun-like', 'orange-giants', 'hot-blue', 'red-dwarfs'] as const;
export type StarKind = (typeof STAR_KINDS)[number];

export interface GalaxyState {
  /** The kind named in the whole Galaxy; null for the Sun and the centre alone. */
  readonly topic: GalaxyTopic | null;
  /** What colour says: `known` leaves the measured stars in colour and turns the model grey. */
  readonly colourBy: ColourBy;
  /** The kind of star lit among the measured stars, picked from their chart; null for none. */
  readonly lit: StarKind | null;
}

export const GALAXY_DEFAULTS: GalaxyState = { topic: null, colourBy: 'light', lit: null };

export const GALAXY_PARAMS: Params<GalaxyState> = {
  topic: choiceOrNull('topic', GALAXY_TOPICS),
  colourBy: choice('colour', COLOUR_BYS, GALAXY_DEFAULTS.colourBy),
  lit: choiceOrNull('lit', STAR_KINDS),
};
