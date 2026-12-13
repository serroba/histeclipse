/**
 * What Flight, four times decides (#1763), as pure functions: whether it is drawn, which finds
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
import { claimLinks } from '../../ui/storyFinds';
import { findStoryOn } from '../findStory';
import { FLIGHT_FINDS, type Claim, type FlightFind } from './finds';
import { rowName } from './rows';
import { wingStageName } from './stages';

/** Whether the layer draws: on, on the globe, in deep time on the plates' span. */
export function flightOn(state: ViewState): boolean {
  return findStoryOn(state, 'flight');
}

export type FlightMark = FindMark<FlightFind>;

const FINDS: ReadonlyMap<string, FlightFind> = new Map(FLIGHT_FINDS.map((find) => [find.id, find]));

/** A find's look: its wing's colour. */
export function findClass(find: FlightFind): string {
  return `is-stage-${find.stage}`;
}

/** The finds marked at `ma`, in the file's order: those within `aroundMa` of when they lived. */
export function flightMarks(data: StoryFinds, ma: number): FlightMark[] {
  return findMarks(data, FINDS, ma);
}

/** What the layer says at `ma`: how many finds are near, if any. */
export function flightText(marks: readonly FlightMark[]): string {
  if (marks.length === 0) return 'No find of Flight, four times near this moment.';
  return marks.length === 1
    ? marks.map((mark) => mark.find.name).join('')
    : `${String(marks.length)} finds of Flight, four times`;
}

/**
 * A find's card: the animal, its wing and what it is made of, whether it flew, its row, when,
 * what it keeps, how big, what is argued, what could not be read, the amber's ethics, where else
 * it is told, and where, with its papers.
 */
export function flightCard(find: FlightFind, site: StoryFindSite): MarkerCardContent {
  const optional = (label: string, claim: Claim | undefined): (readonly [string, string])[] =>
    claim === undefined ? [] : [[label, claim.text] as const];
  const claims: Claim[] = [
    find.wing,
    find.flew,
    find.when,
    find.what,
    ...[find.size, find.argued, find.unread, find.ethics].filter(
      (claim): claim is Claim => claim !== undefined,
    ),
    find.where,
  ];
  return {
    title: find.name,
    facts: [
      ['Animal', find.animal],
      ['Wing', `${wingStageName(find)}. ${find.wing.text}`],
      ['Flew', find.flew.text],
      ['Row', rowName(find.row)],
      ['When', find.when.text],
      ['What', find.what.text],
      ...optional('Size', find.size),
      ...optional('Argued', find.argued),
      ...optional('Not read', find.unread),
      ...optional('Amber', find.ethics),
      ...(find.elsewhere === undefined ? [] : [['Also told', find.elsewhere] as const]),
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
  return find === undefined || site === undefined ? null : flightCard(find, site);
}
