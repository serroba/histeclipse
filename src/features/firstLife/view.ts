/**
 * What First life's part decides (#1765), as pure functions: whether it is drawn, which finds are
 * marked at a moment and where, how each looks, and a find's card. What every story of finds
 * decides alike is `data/storyFinds.ts`'s.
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
import { claimLinks, standingClass } from '../../ui/storyFinds';
import { findStoryOn } from '../findStory';
import { DISPUTE_KINDS, evidenceName, WITHDRAWN } from './evidence';
import { LIFE_FINDS, type Claim, type LifeFind } from './finds';

/** The span it draws on: all of Earth's history, since its finds are older than every other's. */
export const FIRST_LIFE_SCALES: readonly DeepScale[] = ['eons'];

/** Whether the layer draws: on, on the globe, in deep time on the eons' span. */
export function firstLifeOn(state: ViewState): boolean {
  return findStoryOn(state, 'firstLife', FIRST_LIFE_SCALES);
}

export type LifeMark = FindMark<LifeFind>;

const FINDS: ReadonlyMap<string, LifeFind> = new Map(LIFE_FINDS.map((find) => [find.id, find]));

/** A find's look: its kind's colour, and its outline dashed if disputed, hollow if withdrawn. */
export function findClass(find: LifeFind): string {
  const standing =
    find.withdrawn === true ? 'withdrawn' : find.disputed === undefined ? undefined : 'disputed';
  return [`is-evidence-${find.evidence}`, standingClass(standing)]
    .filter((part) => part !== '')
    .join(' ');
}

/**
 * Its kind of evidence, as the key names it, and how it stands: "Carbon chemistry. Disputed: read
 * as non-biological; its age argued." or "Biomarkers. Withdrawn by its own authors’ later work…".
 */
export function evidenceLine(find: LifeFind): string {
  const name = evidenceName(find.evidence);
  if (find.withdrawn === true) return `${name}. ${WITHDRAWN}.`;
  if (find.disputed === undefined) return `${name}.`;
  return `${name}. Disputed: ${find.disputed.map((kind) => DISPUTE_KINDS[kind]).join('; ')}.`;
}

/** The finds marked at `ma`, in the file's order: those within `aroundMa` of when they lived. */
export function lifeMarks(data: StoryFinds, ma: number): LifeMark[] {
  return findMarks(data, FINDS, ma);
}

/** What the layer says at `ma`: how many finds are near, if any. */
export function firstLifeText(marks: readonly LifeMark[]): string {
  if (marks.length === 0) return 'No trace of first life near this moment.';
  return marks.length === 1
    ? marks.map((mark) => mark.find.name).join('')
    : `${String(marks.length)} traces of first life`;
}

/**
 * A find's card: its kind of evidence and how it stands, the claim, when, what it keeps, the
 * claim and its critics, notices, what could not be read and where, with its papers.
 */
export function lifeCard(find: LifeFind, site: StoryFindSite): MarkerCardContent {
  const optional = (label: string, claim: Claim | undefined): (readonly [string, string])[] =>
    claim === undefined ? [] : [[label, claim.text] as const];
  const claims: Claim[] = [
    find.claim,
    find.when,
    find.what,
    find.argued,
    ...[find.notices, find.unread].filter((claim): claim is Claim => claim !== undefined),
    find.where,
  ];
  return {
    title: find.name,
    facts: [
      ['Evidence', evidenceLine(find)],
      ['Claim', find.claim.text],
      ['When', find.when.text],
      ['What', find.what.text],
      ['Argued', find.argued.text],
      ...optional('Notices', find.notices),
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
  return find === undefined || site === undefined ? null : lifeCard(find, site);
}
