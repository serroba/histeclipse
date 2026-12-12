/**
 * What the feathered animals' part decides (#1575), as pure functions: whether they are drawn,
 * which finds are marked at a moment and where the plates had them, and a find's card.
 */

import { featherSiteThen, type FeatherSite, type FeatherSites } from '../../data/feathers';
import { SOURCES } from '../../sources/registry';
import type { GeoPoint, ViewState } from '../../state/viewState';
import type { Anchor } from '../../text/passages';
import type { MarkerCardContent } from '../../ui/markerCard';
import { FEATHER_FINDS, STAGES, type Claim, type FeatherFind } from './finds';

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
  return (
    state.layers.has('feathers') &&
    state.mode === 'globe' &&
    state.ma !== null &&
    state.deepScale === 'all'
  );
}

export interface FeatherMark {
  readonly find: FeatherFind;
  readonly site: FeatherSite;
  readonly point: GeoPoint;
}

const FINDS: ReadonlyMap<string, FeatherFind> = new Map(
  FEATHER_FINDS.map((find) => [find.id, find]),
);

/**
 * The finds marked at `ma`, in the file's order: those within `aroundMa` of when they lived,
 * where the plates had them. None where the plate model has no place for one then (the amber).
 */
export function featherMarks(data: FeatherSites, ma: number): FeatherMark[] {
  return data.sites.flatMap((site) => {
    const find = FINDS.get(site.id);
    if (find === undefined || Math.abs(site.ma - ma) > data.aroundMa) return [];
    const point = featherSiteThen(data, site, ma);
    return point === null ? [] : [{ find, site, point }];
  });
}

/** When the finds lived, Ma, each once, oldest first: play eases near each. */
export function featherMoments(data: FeatherSites): number[] {
  return [...new Set(data.sites.map((site) => site.ma))].sort((a, b) => b - a);
}

/** What the layer says at `ma`: how many finds are near, if any. */
export function feathersText(marks: readonly FeatherMark[]): string {
  if (marks.length === 0) return 'No feathered find near this moment.';
  return marks.length === 1
    ? (marks[0]?.find.taxon ?? '')
    : `${String(marks.length)} feathered finds`;
}

/** The sources claims rest on, as links, each once. */
function claimLinks(claims: readonly Claim[]): { label: string; href: string }[] {
  const ids = [...new Set(claims.flatMap((claim) => claim.sources))];
  return ids.map((id) => ({ label: SOURCES[id].name, href: SOURCES[id].url }));
}

/** A find's card: what it is, when it lived, its feathers, and what is argued, each with its papers. */
export function featherCard(find: FeatherFind, site: FeatherSite): MarkerCardContent {
  const place =
    find.gobi === true && !site.name.includes('Gobi') ? `${site.name}, Gobi` : site.name;
  const claims: Claim[] = [
    find.when,
    find.feathers,
    ...(find.colour === undefined ? [] : [find.colour]),
    ...(find.argued === undefined ? [] : [find.argued]),
    ...(find.placed === undefined ? [] : [find.placed]),
    ...(find.ethics === undefined ? [] : [find.ethics]),
  ];
  return {
    title: find.taxon,
    facts: [
      ['Branch', find.branch],
      ['Specimen', find.specimen],
      ['When', find.when.text],
      ['Feathers', `${STAGES[find.stage]}. ${find.feathers.text}`],
      ...(find.colour === undefined ? [] : [['Colour', find.colour.text] as const]),
      ...(find.argued === undefined ? [] : [['Argued', find.argued.text] as const]),
      ['Place', find.placed === undefined ? place : `${place}. ${find.placed.text}`],
      ...(find.ethics === undefined ? [] : [['Ethics', find.ethics.text] as const]),
    ],
    links: claimLinks(claims),
  };
}

/** When each find lived, Ma, by its id: the figure's tree puts each at its age. */
export function findAges(data: FeatherSites): ReadonlyMap<string, number> {
  return new Map(data.sites.map((site) => [site.id, site.ma]));
}

/** A find's card by its id, from the places file, shown or not: the figure's dots open it. */
export function findCard(data: FeatherSites, id: string): MarkerCardContent | null {
  const find = FINDS.get(id);
  const site = data.sites.find((candidate) => candidate.id === id);
  return find === undefined || site === undefined ? null : featherCard(find, site);
}

/**
 * A find's card by its id if it lived within `aroundMa` of `ma`: a search opens it at its moment,
 * so its card opens there even where the plates have no place to mark it (the amber).
 */
export function nearFindCard(data: FeatherSites, id: string, ma: number): MarkerCardContent | null {
  const site = data.sites.find((candidate) => candidate.id === id);
  return site === undefined || Math.abs(site.ma - ma) > data.aroundMa ? null : findCard(data, id);
}

/** The mark a marker's key names, if it is a find's and shown. */
export function pickedMark(marks: readonly FeatherMark[], key: string): FeatherMark | undefined {
  return marks.find((mark) => mark.find.id === key);
}
