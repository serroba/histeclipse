/**
 * What the road to mammals' part decides (#1759), as pure functions: whether it is drawn, which
 * finds are marked at a moment and where the plates had them, how each looks, and a find's card.
 * What every story of finds decides alike is `data/storyFinds.ts`'s.
 */

import {
  findMarks,
  siteOf,
  type FindMark,
  type StoryFinds,
  type StoryFindSite,
} from '../../data/storyFinds';
import type { ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import { claimLinks } from '../../ui/storyFinds';
import { findStoryOn } from '../findStory';
import { SYNAPSID_FINDS, type Claim, type SynapsidFind } from './finds';
import { rowName } from './rows';
import { jawStageName } from './stages';

/** Whether the layer draws: on, on the globe, in deep time on the plates' span. */
export function synapsidsOn(state: ViewState): boolean {
  return findStoryOn(state, 'synapsids');
}

export type SynapsidMark = FindMark<SynapsidFind>;

const FINDS: ReadonlyMap<string, SynapsidFind> = new Map(
  SYNAPSID_FINDS.map((find) => [find.id, find]),
);

/** A find's look: its jaw stage's colour. */
export function findClass(find: SynapsidFind): string {
  return `is-stage-${find.stage}`;
}

/** The finds marked at `ma`, in the file's order: those within `aroundMa` of when they lived. */
export function synapsidMarks(data: StoryFinds, ma: number): SynapsidMark[] {
  return findMarks(data, FINDS, ma);
}

/** What the layer says at `ma`: how many finds are near, if any. */
export function synapsidsText(marks: readonly SynapsidMark[]): string {
  if (marks.length === 0) return 'No find of the road to mammals near this moment.';
  return marks.length === 1
    ? marks.map((mark) => mark.find.name).join('')
    : `${String(marks.length)} finds of the road to mammals`;
}

/**
 * A find's card: the animal, its jaw joint and ear and how that is known, its branch, when, what
 * it keeps, how big, what is argued, what could not be read and where, with its papers.
 */
export function synapsidCard(find: SynapsidFind, site: StoryFindSite): MarkerCardContent {
  const optional = (label: string, claim: Claim | undefined): (readonly [string, string])[] =>
    claim === undefined ? [] : [[label, claim.text] as const];
  const claims: Claim[] = [
    find.jaw,
    find.when,
    find.what,
    ...[find.size, find.argued, find.unread].filter((claim): claim is Claim => claim !== undefined),
    find.where,
  ];
  return {
    title: find.name,
    facts: [
      ['Animal', find.animal],
      ['Jaw and ear', `${jawStageName(find)}. ${find.jaw.text}`],
      ['Branch', rowName(find.row)],
      ['When', find.when.text],
      ['What', find.what.text],
      ...optional('Size', find.size),
      ...optional('Argued', find.argued),
      ...optional('Not read', find.unread),
      ['Place', `${site.name}. ${find.where.text}`],
    ],
    links: claimLinks(claims),
  };
}

/**
 * A find's card by its id, from the places file, shown or not: the figure's dots open it. With
 * `ma`, only if it lived within `aroundMa` of it.
 */
export function findCard(data: StoryFinds, id: string, ma?: number): MarkerCardContent | null {
  const find = FINDS.get(id);
  const site = siteOf(data, id, ma);
  return find === undefined || site === undefined ? null : synapsidCard(find, site);
}
