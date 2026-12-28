/**
 * One kind of thing at a time in the whole Galaxy (#2322). The names of its arms, its black
 * holes, its nebulae and its planets together cover the Galaxy and one another. So at rest only
 * the Sun and Sagittarius A* are named; a topic picked from a phone's row (`galaxyTopics.ts`) or
 * a wide screen's side panel (`sidePanel.ts`, #2343) names its own kind and dims the rest. How
 * each kind is marked is in `topicMarks.ts`.
 *
 * Pure.
 */

import { ARMS } from '../../astro/milkyWay';
import type { GalaxyTopic } from '../../state/slices/galaxy';

/** The topic open, or `rest` for none. Null, where the Galaxy is not seen whole as it is today,
 * names every kind at once. */
export type TopicShown = GalaxyTopic | 'rest';

/** Earth radii in a light-year. */
export const LY = 9_460_730_472_580.8 / 6378.137;
/** Scene radii from Earth past which the Galaxy is seen as a whole, not the Sun's neighbours... */
export const WHOLE_FROM = 4000 * LY;
/** ...and past which it gives way to the galaxies about it (`galaxyLayer.ts`). */
export const WHOLE_TO = 5e14;

/** The topic in force with the camera `distance` from Earth: none in among the stars. */
export function topicAt(topic: TopicShown | null | undefined, distance: number): TopicShown | null {
  return distance > WHOLE_FROM && distance <= WHOLE_TO ? (topic ?? null) : null;
}

/**
 * The Galaxy as its picture is drawn while colour says how we know it (#2339). The black holes,
 * the nebulae and the arms have their own colours only while their own topic is open, so that a
 * colour never says two things at once: at rest the picture is that of Stars, which marks none.
 */
export function knownAt<
  Space extends { readonly topic: TopicShown | null; readonly known: boolean },
>(space: Space | null): Space | null {
  return space?.known === true && space.topic === 'rest' ? { ...space, topic: 'stars' } : space;
}

/** How bright the stars are left: the old ones, and the young ones along the arms. */
export function starlight(topic: TopicShown | null): {
  readonly old: number;
  readonly arms: number;
} {
  // Stars is the starlight itself: nothing dims.
  if (topic === null || topic === 'rest' || topic === 'stars') return { old: 1, arms: 1 };
  return topic === 'arms' ? { old: 0.4, arms: 1 } : { old: 0.4, arms: 0.4 };
}

/**
 * Whether the stars with planets wear their halo (#2338). In the whole Galaxy only while Planets
 * is the open topic: at rest the stars are their own colour and light, and nothing is ringed.
 * With no topic in force, in among the stars, they stay marked.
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
