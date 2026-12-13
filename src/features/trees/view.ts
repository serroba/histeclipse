/**
 * What the trees' part decides (#1602), as pure functions: whether they are drawn, which finds are
 * marked at a moment and where the plates had them, how each looks, and a find's card. What every
 * story of finds decides alike is `data/storyFinds.ts`'s.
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
import { figureContent, withFigureLinks } from '../findFigures';
import { TREE_FIGURES } from './figures';
import { claimLinks } from '../../ui/storyFinds';
import { findStoryOn } from '../findStory';
import { BRANCHES } from './branches';
import { KINDS, TREE_FINDS, type Claim, type TreeBranch, type TreeFind } from './finds';

/** Whether the layer draws: on, on the globe, in deep time on the plates' span. */
export function treesOn(state: ViewState): boolean {
  return findStoryOn(state, 'trees');
}

export type TreeMark = FindMark<TreeFind>;

const FINDS: ReadonlyMap<string, TreeFind> = new Map(TREE_FINDS.map((find) => [find.id, find]));

/** A branch's name, as the figure's tree names it; the finds of many branches, so. */
export function branchName(branch: TreeBranch): string {
  return BRANCHES.find((each) => each.id === branch)?.name ?? 'Many branches';
}

/** A find's look: its branch's colour. */
export function findClass(find: TreeFind): string {
  return `is-branch-${find.branch}`;
}

/** The finds marked at `ma`, in the file's order: those within `aroundMa` of when they lived. */
export function treeMarks(data: StoryFinds, ma: number): TreeMark[] {
  return findMarks(data, FINDS, ma);
}

/** What the layer says at `ma`: how many finds are near, if any. */
export function treesText(marks: readonly TreeMark[]): string {
  if (marks.length === 0) return 'No tree find near this moment.';
  return marks.length === 1
    ? marks.map((mark) => mark.find.name).join('')
    : `${String(marks.length)} tree finds`;
}

/**
 * A find's card: its trees and their branch, what it keeps, when, what it is, how big, what is
 * argued and where, with its papers.
 */
export function treeCard(find: TreeFind, site: StoryFindSite): MarkerCardContent {
  const claims: Claim[] = [
    find.when,
    find.what,
    ...(find.size === undefined ? [] : [find.size]),
    ...(find.argued === undefined ? [] : [find.argued]),
    ...(find.where === undefined ? [] : [find.where]),
  ];
  const figure = figureContent(TREE_FIGURES[find.id], import.meta.env.BASE_URL);
  return {
    title: find.name,
    facts: [
      ['Trees', find.trees],
      ['Branch', branchName(find.branch)],
      ['Kept', KINDS[find.kind]],
      ['When', find.when.text],
      ['What', find.what.text],
      ...(find.size === undefined ? [] : [['Size', find.size.text] as const]),
      ...(find.argued === undefined ? [] : [['Argued', find.argued.text] as const]),
      ['Place', find.where === undefined ? site.name : `${site.name}. ${find.where.text}`],
    ],
    ...(figure.image === undefined ? {} : { image: figure.image }),
    links: withFigureLinks(figure.links, claimLinks(claims)),
  };
}

/**
 * A find's card by its id, from the places file, shown or not: the figure's dots open it. With
 * `ma`, only if it lived within `aroundMa` of it.
 */
export function findCard(data: StoryFinds, id: string, ma?: number): MarkerCardContent | null {
  const find = FINDS.get(id);
  const site = siteOf(data, id, ma);
  return find === undefined || site === undefined ? null : treeCard(find, site);
}
