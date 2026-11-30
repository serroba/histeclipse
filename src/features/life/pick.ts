/**
 * An animal's story as a search's anchor asks for it (#1436): its pick names the story, as
 * `life:mammals-41045-41066` (the group, the lineage told and the kind picked out in it), and
 * the life part tells it when the anchor is opened, as the animals' finder does.
 */

import { LIFE_GROUPS, type LifeGroup } from '../../data/lifeStories';
import type { LifeStory } from '../../state/viewState';

/** A story's parts, as its link and its pick name them. */
const parts = (group: LifeGroup, pbdb: number, focus: number | null): string[] =>
  [group, pbdb, focus].filter((part) => part !== null).map(String);

/** The pick that tells a story. */
export function lifePick(group: LifeGroup, pbdb: number, focus: number | null): string {
  return `life:${parts(group, pbdb, focus).join('-')}`;
}

/** The link's part that shows a story: `life=mammals:41045:41066`. */
export function lifeView(group: LifeGroup, pbdb: number, focus: number | null): string {
  return `life=${parts(group, pbdb, focus).join(':')}`;
}

const isGroup = (name: string): name is LifeGroup =>
  (LIFE_GROUPS as readonly string[]).includes(name);

/** The story a pick asks for, or null if it is not a story's. */
export function pickedLife(key: string): LifeStory | null {
  const match = /^life:([a-z]+)-(\d+)(?:-(\d+))?$/.exec(key);
  const group = match?.[1];
  const pbdb = match?.[2];
  if (group === undefined || pbdb === undefined || !isGroup(group)) return null;
  return { group, pbdb: Number(pbdb), focus: match?.[3] === undefined ? null : Number(match[3]) };
}
