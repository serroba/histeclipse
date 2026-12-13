/**
 * What Back to the water's part decides (#1753), as pure functions: whether it is drawn, which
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
import { SEA_FINDS, type Claim, type SeaFind } from './finds';
import { rowName } from './rows';
import { stageName } from './stages';

/** Whether the layer draws: on, on the globe, in deep time on the plates' span. */
export function seaReturnsOn(state: ViewState): boolean {
  return findStoryOn(state, 'seaReturns');
}

export type SeaMark = FindMark<SeaFind>;

const FINDS: ReadonlyMap<string, SeaFind> = new Map(SEA_FINDS.map((find) => [find.id, find]));

/** A find's look: its stage's colour. */
export function findClass(find: SeaFind): string {
  return `is-stage-${find.stage}`;
}

/** How far back to the sea it went, as the key names it, "inferred" where its card says so. */
export function seaStageName(find: SeaFind): string {
  return find.inferred === true ? `${stageName(find.stage)}, inferred` : stageName(find.stage);
}

/** The finds marked at `ma`, in the file's order: those within `aroundMa` of when they lived. */
export function seaMarks(data: StoryFinds, ma: number): SeaMark[] {
  return findMarks(data, FINDS, ma);
}

/** What the layer says at `ma`: how many finds are near, if any. */
export function seaReturnsText(marks: readonly SeaMark[]): string {
  if (marks.length === 0)
    return 'No find of the animals that went back to the sea near this moment.';
  return marks.length === 1
    ? marks.map((mark) => mark.find.name).join('')
    : `${String(marks.length)} finds of animals that went back to the sea`;
}

/**
 * A find's card: the animal, how far back to the sea it went and why, its return, when, what it
 * keeps, how big, what is argued, what could not be read and where, with its papers.
 */
export function seaCard(find: SeaFind, site: StoryFindSite): MarkerCardContent {
  const optional = (label: string, claim: Claim | undefined): (readonly [string, string])[] =>
    claim === undefined ? [] : [[label, claim.text] as const];
  const claims: Claim[] = [
    find.sea,
    find.when,
    find.what,
    ...[find.size, find.argued, find.unread].filter((claim): claim is Claim => claim !== undefined),
    find.where,
  ];
  return {
    title: find.name,
    facts: [
      ['Animal', find.animal],
      ['Back to the sea', `${seaStageName(find)}. ${find.sea.text}`],
      ['Return', rowName(find.row)],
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
  return find === undefined || site === undefined ? null : seaCard(find, site);
}
