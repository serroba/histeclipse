/**
 * What the snowball layer decides (#1547), as pure functions: whether it draws, which places are
 * marked at a moment and where the plates had them, when play eases, and a place's card.
 */

import type { PlaySpan } from '../../deepTime/playEase';
import { dustAt, SNOWBALL_CHOICES, snowballAt, type SnowballModel } from '../../deepTime/sketch';
import { snowballSiteThen, type SnowballSite, type SnowballSites } from '../../data/snowball';
import type { GeoPoint, ViewState } from '../../state/viewState';
import { SNOWBALL_VIGNETTES } from '../../ui/milestoneVignettes';
import type { MarkerCardContent } from '../../ui/markerCard';
import {
  claimLinks,
  estimateOf,
  GLACIATIONS,
  HOW_FROZEN,
  SITE_NOTES,
  type Glaciation,
} from './glaciations';
import { evidenceClaims, evidenceFacts } from './evidence';
import { capDegrees, type IceMoment } from './iceLayer';
import { MAKGANYENE, makganyeneMark, type MakganyeneMark } from './makganyene';

/** How far either side of its glaciation a place is marked, Ma. */
const AROUND_MA = 5;

/** Whether the layer draws: on, on the globe, in deep time on a span reaching the Cryogenian. */
export function snowballOn(state: ViewState): boolean {
  return (
    state.layers.has('snowball') &&
    state.mode === 'globe' &&
    state.ma !== null &&
    state.deepScale !== 'ice'
  );
}

/** The glaciation at or near `ma`: the one it falls in, else the nearest within reach. */
export function glaciationNear(ma: number): Glaciation | null {
  const away = (each: Glaciation): number =>
    ma > each.began ? ma - each.began : ma < each.ended ? each.ended - ma : 0;
  const near = GLACIATIONS.filter((each) => away(each) <= AROUND_MA);
  return near.reduce<Glaciation | null>(
    (best, each) => (best === null || away(each) < away(best) ? each : best),
    null,
  );
}

export interface SnowballMark {
  readonly kind: 'cryogenian';
  readonly site: SnowballSite;
  readonly glaciation: Glaciation;
  readonly point: GeoPoint;
}

/** A place marked: a Cryogenian glaciation's, where the plates had it, or the Makganyene's. */
export type DrawnMark = SnowballMark | MakganyeneMark;

/**
 * The places marked at `ma`: those of the glaciation near it, where the plates had them; near
 * the Makganyene, its rocks where they are today (#1551).
 */
export function snowballMarks(data: SnowballSites, ma: number): DrawnMark[] {
  const first = makganyeneMark(ma);
  if (first !== null) return [first];
  const glaciation = glaciationNear(ma);
  if (glaciation === null) return [];
  return data.sites.flatMap((site) => {
    const point = site.glaciations.includes(glaciation.id)
      ? snowballSiteThen(data, site, ma)
      : null;
    return point === null ? [] : [{ kind: 'cryogenian' as const, site, glaciation, point }];
  });
}

/** When the glaciations began and ended, Ma, and the Makganyene's dated end: play eases near each. */
export function snowballMoments(): number[] {
  return [MAKGANYENE.ended, ...GLACIATIONS.flatMap((each) => [each.began, each.ended])];
}

/**
 * The glaciations as spans play slows through (#1566), older end first, so each can be watched
 * as it passes: the Makganyene's between its bracketing dates.
 */
export function snowballSpans(): PlaySpan[] {
  return [
    [MAKGANYENE.began, MAKGANYENE.ended],
    ...GLACIATIONS.map((each): PlaySpan => [each.began, each.ended]),
  ];
}

/** The glaciations whose start deep time passed playing from `from` towards today to `to`. */
export function glaciationsPassed(from: number, to: number): Glaciation[] {
  return GLACIATIONS.filter((each) => from > each.began && each.began >= to);
}

/** What the layer says at `ma`: the glaciation near, if any. */
export function snowballText(marks: readonly DrawnMark[]): string {
  const [first] = marks;
  return first === undefined ? 'No snowball glaciation near this moment.' : first.glaciation.title;
}

const ROLE: Readonly<Record<SnowballSite['role'], string>> = {
  cause: 'argued to have set it off',
  record: 'where it is read in the rocks',
};

/** A latitude in words: "21.4°N". */
function latitudeWords(latitude: number): string {
  return `${Math.abs(latitude).toFixed(0)}°${latitude < 0 ? 'S' : 'N'}`;
}

/** Where the drawn plate model puts a place at `ma`, and what that can and cannot say. */
export function platesFact(data: SnowballSites, site: SnowballSite, ma: number): string | null {
  const then = snowballSiteThen(data, site, ma);
  if (then === null) return null;
  return `[Cao et al.](cao2024)’s (2024) plate model, the continents drawn, puts it at ${latitudeWords(then.latitude)} then. The rocks’ magnetism fixes ancient latitudes, not longitudes, and models differ.`;
}

/** A place's card: its glaciation, how it began, lasted and ended, and what is argued. */
export function snowballCard(
  mark: SnowballMark,
  plates: string | null = null,
  model: SnowballModel = 'hard',
): MarkerCardContent {
  const { site, glaciation } = mark;
  const note = SITE_NOTES[site.id];
  const vignette = SNOWBALL_VIGNETTES[glaciation.estimate];
  return {
    title: glaciation.title,
    ...(vignette === undefined ? {} : { vignette }),
    facts: [
      ['Here', `${site.name}: ${ROLE[site.role]}`],
      ...(note === undefined ? [] : [['Shows', note.text] as const]),
      ['When', estimateOf(glaciation)],
      ['Began', glaciation.start.text],
      ['Lasted', glaciation.lasted.text],
      ['Ended', glaciation.end.text],
      ['After', glaciation.after.text],
      ...evidenceFacts(model),
      ...(plates === null ? [] : [['Plates', plates] as const]),
    ],
    links: claimLinks([
      ...(note === undefined ? [] : [note]),
      glaciation.start,
      glaciation.lasted,
      glaciation.end,
      glaciation.after,
      ...evidenceClaims(model),
      HOW_FROZEN,
      ...(plates === null ? [] : [{ text: plates, sources: ['cao2024'] as const }]),
    ]),
    note: HOW_FROZEN.text,
  };
}

/** The mark a marker's key names, if it is shown. */
export function pickedMark(marks: readonly DrawnMark[], key: string): DrawnMark | undefined {
  return marks.find((mark) => mark.site.id === key);
}

/**
 * The ice deep time draws as it passes a snowball with the layer on (#1573), its skin to zoom
 * into: as far as the chosen snowball reaches, dusty late in it; null outside one, or off.
 */
export function playedIce(state: Pick<ViewState, 'layers' | 'ma' | 'snowball'>): IceMoment | null {
  if (!state.layers.has('snowball') || state.ma === null) return null;
  const episode = snowballAt(state.ma);
  if (episode === null) return null;
  return {
    reach: capDegrees(SNOWBALL_CHOICES[state.snowball].iceEdge, 1),
    dust: dustAt(episode, state.ma),
  };
}
