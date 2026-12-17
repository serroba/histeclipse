/**
 * What First animals' part decides (#1757), as pure functions: whether it is drawn, which finds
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
import type { DeepScale, ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import { claimLinks } from '../../ui/storyFinds';
import { findStoryOn } from '../findStory';
import { ANIMAL_FINDS, type AnimalFind, type Claim } from './finds';
import { rowName } from './rows';
import { stageName } from './stages';

/**
 * The spans it draws on: the plates' 540 Myr, and all of Earth's history, since its oldest finds
 * are older than the elevation maps.
 */
export const FIRST_ANIMALS_SCALES: readonly DeepScale[] = ['all', 'eons'];

/** Whether the layer draws: on, on the globe, in deep time on the plates' span or the eons'. */
export function firstAnimalsOn(state: ViewState): boolean {
  return findStoryOn(state, 'firstAnimals', FIRST_ANIMALS_SCALES);
}

export type AnimalMark = FindMark<AnimalFind>;

const FINDS: ReadonlyMap<string, AnimalFind> = new Map(ANIMAL_FINDS.map((find) => [find.id, find]));

/** A find's look: its stage's colour. */
export function findClass(find: AnimalFind): string {
  return `is-stage-${find.stage}`;
}

/** Its body plan, as the key names it, with "argued", "inferred" or "possibly" where so. */
export function bodyStageName(find: AnimalFind): string {
  const name = stageName(find.stage);
  return find.flag === undefined ? name : `${name}, ${find.flag}`;
}

/** The finds marked at `ma`, in the file's order: those within `aroundMa` of when they lived. */
export function animalMarks(data: StoryFinds, ma: number): AnimalMark[] {
  return findMarks(data, FINDS, ma);
}

/** What the layer says at `ma`: how many finds are near, if any. */
export function firstAnimalsText(marks: readonly AnimalMark[]): string {
  if (marks.length === 0) return 'No find of the first animals near this moment.';
  return marks.length === 1
    ? marks.map((mark) => mark.find.name).join('')
    : `${String(marks.length)} finds of the first animals`;
}

/**
 * A find's card: the animal, its body plan and why, its branch, when, what it keeps, how big,
 * what is argued, what could not be read and where, with its papers.
 */
export function animalCard(find: AnimalFind, site: StoryFindSite): MarkerCardContent {
  const optional = (label: string, claim: Claim | undefined): (readonly [string, string])[] =>
    claim === undefined ? [] : [[label, claim.text] as const];
  const claims: Claim[] = [
    find.body,
    find.when,
    find.what,
    ...[find.size, find.argued, find.unread].filter((claim): claim is Claim => claim !== undefined),
    find.where,
  ];
  return {
    title: find.name,
    facts: [
      ['Animal', find.animal],
      ['Body plan', `${bodyStageName(find)}. ${find.body.text}`],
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
  return find === undefined || site === undefined ? null : animalCard(find, site);
}
