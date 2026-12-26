/**
 * One kind of thing at a time in the whole Galaxy (#2322). On a phone the names of its arms, its
 * black holes, its nebulae and its planets together cover the Galaxy and one another. So at rest
 * only the Sun and Sagittarius A* are named; a topic picked from the row (`galaxyTopics.ts`) names
 * its own kind and dims the rest. Every dot stays where it is, to be tapped, whatever is open.
 *
 * Pure.
 */

import { ARMS } from '../../astro/milkyWay';
import type { GalaxyTopic } from '../../state/slices/galaxy';

/** The topic open, or `rest` for none. Null, on a wide screen, names every kind at once. */
export type TopicShown = GalaxyTopic | 'rest';

/** Earth radii in a light-year. */
export const LY = 9_460_730_472_580.8 / 6378.137;
/** Scene radii from Earth past which the Galaxy is seen as a whole, not the Sun's neighbours... */
export const WHOLE_FROM = 4000 * LY;
/** ...and past which it gives way to the galaxies about it (`galaxyLayer.ts`). */
const WHOLE_TO = 5e14;

/** The topic in force with the camera `distance` from Earth: none in among the stars. */
export function topicAt(topic: TopicShown | null | undefined, distance: number): TopicShown | null {
  return distance > WHOLE_FROM && distance <= WHOLE_TO ? (topic ?? null) : null;
}

/** How bright the stars are left: the old ones, and the young ones along the arms. */
export function starlight(topic: TopicShown | null): {
  readonly old: number;
  readonly arms: number;
} {
  if (topic === null || topic === 'rest') return { old: 1, arms: 1 };
  return topic === 'arms' ? { old: 0.4, arms: 1 } : { old: 0.4, arms: 0.4 };
}

/** How bright the black holes' rings are left. */
export function ringlight(topic: TopicShown | null): number {
  return topic === null || topic === 'rest' || topic === 'black-holes' ? 1 : 0.12;
}

/**
 * Whether the stars with planets wear their halo (#2338). On a phone only while Planets is the
 * open topic: at rest the stars are their own colour and light, and nothing is ringed. A wide
 * screen has no row to open a topic from, and names every kind at once, so there they stay marked.
 */
export function haloShown(topic: TopicShown | null): boolean {
  return topic === null || topic === 'planets';
}

const ALWAYS = new Set(['sun', 'centre']);
const ARM_IDS = new Set<string>(ARMS.map(({ id }) => id));

/** Whether the Galaxy names this one of its own names (`galaxyNames`) under a topic. */
export function namedUnder(topic: TopicShown | null, key: string): boolean {
  if (topic === null || ALWAYS.has(key)) return true;
  if (topic === 'arms') return ARM_IDS.has(key);
  return topic === 'black-holes' && !ARM_IDS.has(key);
}
