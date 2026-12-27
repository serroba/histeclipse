/**
 * How each kind of thing in the Galaxy is marked on a phone (#2332). At rest a black hole or a
 * nebula is one small glint in its kind's colour: no ring, no name, and nothing to tap. Opening a
 * topic (`galaxyTopics.ts`) draws that kind's rings, to be tapped, and takes the other kinds'
 * glints away. The one picked keeps its ring and its name whatever is open.
 *
 * A wide screen has no row to open a topic from, so there every kind keeps its rings.
 *
 * Pure.
 */

import type { GalaxyTopic } from '../../state/slices/galaxy';
import type { TopicShown } from './topicLight';

/** Rings to be tapped, glints to be looked at, or nothing. */
export type Marks = 'rings' | 'glints' | 'hidden';

/** A glint's width on screen, CSS px. */
export const GLINT = 3;

/** How `kind` is marked with `topic` in force (`topicAt`): null is a wide screen. */
export function marksUnder(topic: TopicShown | null, kind: GalaxyTopic): Marks {
  if (topic === null || topic === kind) return 'rings';
  return topic === 'rest' ? 'glints' : 'hidden';
}

/** Each one's size under its marks: a whole ring for the one picked, the rest glints. */
export function glintSizes(keys: readonly string[], selected: string | null): number[] {
  return keys.map((key) => (key === selected ? 1 : 0));
}
