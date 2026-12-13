/**
 * What the flowers' part decides (#1599), as pure functions: whether they are drawn, which finds
 * are marked at a moment and where the plates had them, how each looks, and a find's card. What
 * every story of finds decides alike is `data/storyFinds.ts`'s.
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
import { FLOWER_FIGURES } from './figures';
import { claimLinks } from '../../ui/storyFinds';
import { findStoryOn } from '../findStory';
import { FLOWER_FINDS, type Claim, type FlowerFind } from './finds';

/** Whether the layer draws: on, on the globe, in deep time on the plates' span. */
export function flowersOn(state: ViewState): boolean {
  return findStoryOn(state, 'flowers');
}

export type FlowerMark = FindMark<FlowerFind>;

const FINDS: ReadonlyMap<string, FlowerFind> = new Map(FLOWER_FINDS.map((find) => [find.id, find]));

/** Whether a find is a claim argued, not accepted: the Jurassic flowers. */
function isArgued(find: FlowerFind): boolean {
  return find.branch === 'claimed';
}

/** A find's look: its kind's colour, hatched where argued. */
export function findClass(find: FlowerFind): string {
  return `is-kind-${find.kind}${isArgued(find) ? ' is-argued' : ''}`;
}

/**
 * The finds marked at `ma`, in the file's order: those within `aroundMa` of when they lived,
 * where the plates had them. None where the plate model has no place for one then (the amber).
 */
export function flowerMarks(data: StoryFinds, ma: number): FlowerMark[] {
  return findMarks(data, FINDS, ma);
}

/** What the layer says at `ma`: how many finds are near, if any. */
export function flowersText(marks: readonly FlowerMark[]): string {
  if (marks.length === 0) return 'No flowering-plant find near this moment.';
  return marks.length === 1
    ? (marks[0]?.find.name ?? '')
    : `${String(marks.length)} flowering-plant finds`;
}

/** A find's card: where it is placed, what it is, when, what is argued and where, with its papers. */
export function flowerCard(find: FlowerFind, site: StoryFindSite): MarkerCardContent {
  const claims: Claim[] = [
    find.when,
    find.what,
    ...(find.argued === undefined ? [] : [find.argued]),
    ...(find.where === undefined ? [] : [find.where]),
    ...(find.ethics === undefined ? [] : [find.ethics]),
  ];
  const figure = figureContent(FLOWER_FIGURES[find.id], import.meta.env.BASE_URL);
  return {
    title: find.name,
    facts: [
      ['Placed', find.placed],
      ['Specimen', find.specimen],
      ['When', find.when.text],
      ['What', find.what.text],
      ...(find.argued === undefined ? [] : [['Argued', find.argued.text] as const]),
      ['Place', find.where === undefined ? site.name : `${site.name}. ${find.where.text}`],
      ...(find.ethics === undefined ? [] : [['Ethics', find.ethics.text] as const]),
    ],
    ...(figure.image === undefined ? {} : { image: figure.image }),
    links: withFigureLinks(figure.links, claimLinks(claims)),
  };
}

/**
 * A find's card by its id, from the places file, shown or not: the figure's dots open it. With
 * `ma`, only if it lived within `aroundMa` of it: a search opens it at its moment, so its card
 * opens there even where the plates have no place to mark it (the amber).
 */
export function findCard(data: StoryFinds, id: string, ma?: number): MarkerCardContent | null {
  const find = FINDS.get(id);
  const site = siteOf(data, id, ma);
  return find === undefined || site === undefined ? null : flowerCard(find, site);
}
