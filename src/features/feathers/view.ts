/**
 * What the feathered animals' part decides (#1575), as pure functions: whether they are drawn,
 * which finds are marked at a moment and where the plates had them, and a find's card. What
 * every story of finds decides alike is `data/storyFinds.ts`'s.
 */

import {
  findMarks,
  findMoments,
  siteOf,
  type FindMark,
  type StoryFinds,
  type StoryFindSite,
} from '../../data/storyFinds';
import type { ViewState } from '../../state/viewState';
import type { Anchor } from '../../text/passages';
import type { MarkerCardContent } from '../../ui/markerCard';
import { claimLinks } from '../../ui/storyFinds';
import { findStoryOn } from '../findStory';
import { FEATHER_FINDS, STAGES, type Claim, type FeatherFind } from './finds';
import { BERLIN_SPECIMEN } from './specimen';

/**
 * The living birds' story, as the animals' finder and search open it: Avialae (PBDB 53211), the
 * birds' file's root, told from its oldest finds to today (#1575). Opened as an anchor, so the
 * feathers ask the life part for it by its link and pick, not by importing it.
 */
export const BIRDS_STORY: Anchor = {
  body: 'earth',
  label: 'The birds’ story',
  view: 'life=birds:53211',
  pick: 'life:birds-53211',
};

/** Whether the layer draws: on, on the globe, in deep time on the plates' span. */
export function feathersOn(state: ViewState): boolean {
  return findStoryOn(state, 'feathers');
}

export type FeatherMark = FindMark<FeatherFind>;

const FINDS: ReadonlyMap<string, FeatherFind> = new Map(
  FEATHER_FINDS.map((find) => [find.id, find]),
);

/**
 * The finds marked at `ma`, in the file's order: those within `aroundMa` of when they lived,
 * where the plates had them. None where the plate model has no place for one then (the amber).
 */
export function featherMarks(data: StoryFinds, ma: number): FeatherMark[] {
  return findMarks(data, FINDS, ma);
}

/** When the finds lived, Ma, each once, oldest first: play eases near each. */
export const featherMoments = findMoments;

/** What the layer says at `ma`: how many finds are near, if any. */
export function feathersText(marks: readonly FeatherMark[]): string {
  if (marks.length === 0) return 'No feathered find near this moment.';
  return marks.length === 1
    ? (marks[0]?.find.taxon ?? '')
    : `${String(marks.length)} feathered finds`;
}

function claimFact(label: string, claim: Claim | undefined): [string, string][] {
  return claim === undefined ? [] : [[label, claim.text]];
}

/** A find's card: what it is, when it lived, its feathers, and what is argued, each with its papers. */
export function featherCard(find: FeatherFind, site: StoryFindSite): MarkerCardContent {
  const place =
    find.gobi === true && !site.name.includes('Gobi') ? `${site.name}, Gobi` : site.name;
  const claims: Claim[] = [
    find.when,
    find.feathers,
    ...(find.context === undefined ? [] : [find.context]),
    ...(find.collection === undefined ? [] : [find.collection]),
    ...(find.colour === undefined ? [] : [find.colour]),
    ...(find.argued === undefined ? [] : [find.argued]),
    ...(find.placed === undefined ? [] : [find.placed]),
    ...(find.ethics === undefined ? [] : [find.ethics]),
  ];
  return {
    title: find.taxon,
    ...(find.id === 'archaeopteryx-berlin' ? { model: BERLIN_SPECIMEN } : {}),
    facts: [
      ['Branch', find.branch],
      ['Specimen', find.specimen],
      ['When', find.when.text],
      ['Feathers', `${STAGES[find.stage]}. ${find.feathers.text}`],
      ...claimFact('Context', find.context),
      ...claimFact('Collection', find.collection),
      ...(find.colour === undefined ? [] : [['Colour', find.colour.text] as const]),
      ...(find.argued === undefined ? [] : [['Argued', find.argued.text] as const]),
      ['Place', find.placed === undefined ? place : `${place}. ${find.placed.text}`],
      ...(find.ethics === undefined ? [] : [['Ethics', find.ethics.text] as const]),
    ],
    links: claimLinks(claims),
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
  return find === undefined || site === undefined ? null : featherCard(find, site);
}

/** A find's card by its id if it lived within `aroundMa` of `ma`. */
export function nearFindCard(data: StoryFinds, id: string, ma: number): MarkerCardContent | null {
  return findCard(data, id, ma);
}

/** The mark a marker's key names, if it is a find's and shown. */
export function pickedMark(marks: readonly FeatherMark[], key: string): FeatherMark | undefined {
  return marks.find((mark) => mark.find.id === key);
}
