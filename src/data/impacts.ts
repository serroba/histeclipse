/**
 * Impact craters and impact deposits (`public/data/impacts.json`), from the Impact Earth
 * Database (Western University) by the pipeline's `impacts` command: each with its place, size,
 * target rock and age as the database writes it, read into the oldest and youngest it allows,
 * and its place every 5 million years back on the PALEOMAP reconstruction (the deep-time maps').
 */

import * as v from 'valibot';

import { formatMa } from '../time/format';
import type { GeoPoint } from '../core/geo';
import { getJson, type Fetch } from '../util/fetchJson';
import { pointThen } from './placesThen';
import { HEADER_ADDED } from './header';
import { column } from '../util/column';

const Ma = v.nullable(v.pipe(v.number(), v.minValue(0)));
const integer = v.pipe(v.number(), v.integer());

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const ImpactsSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_ADDED,
  credit: v.pipe(v.string(), v.minLength(1)),
  source: v.pipe(v.string(), v.url()),
  accessed: v.pipe(v.string(), v.regex(/^\d{4}-\d{2}-\d{2}$/)),
  stepMa: v.pipe(v.number(), v.gtValue(0)),
  /** What `then` is multiplied by: a place is latitude and longitude in degrees × scale. */
  scale: v.pipe(v.number(), v.gtValue(0)),
  impacts: v.array(
    v.strictObject({
      id: integer,
      kind: v.picklist(['hypervelocity', 'crater', 'deposit']),
      name: v.pipe(v.string(), v.minLength(1)),
      country: v.string(),
      region: v.string(),
      target: v.string(),
      age: v.string(),
      olderMa: Ma,
      youngerMa: Ma,
      diameterKm: v.nullable(v.pipe(v.number(), v.gtValue(0))),
      /** Its place at each step back from today, latitude and longitude × scale; null on no plate. */
      then: v.pipe(
        v.array(v.nullable(v.tuple([column('latitude', integer), column('longitude', integer)]))),
        v.minLength(1),
      ),
    }),
  ),
  leftOut: v.array(
    v.strictObject({ name: v.string(), kind: v.string(), why: v.pipe(v.string(), v.minLength(1)) }),
  ),
});

export type Impacts = v.InferOutput<typeof ImpactsSchema>;
export type Impact = Impacts['impacts'][number];
type ImpactKind = Impact['kind'];

export async function loadImpacts(url: string, fetchJson: Fetch): Promise<Impacts> {
  return getJson(fetchJson, url, ImpactsSchema);
}

/** The impacts play eases near (#1077): the great ones, 100 km across or more, closely dated. */
const GREAT_KM = 100;
const CLOSELY_MA = 10;

/** When the great impacts struck, Ma: the middle of each one's dated span. */
export function greatImpacts(data: Impacts): number[] {
  return data.impacts.flatMap(({ diameterKm, olderMa, youngerMa }) =>
    diameterKm !== null &&
    diameterKm >= GREAT_KM &&
    olderMa !== null &&
    youngerMa !== null &&
    olderMa - youngerMa <= CLOSELY_MA
      ? [(olderMa + youngerMa) / 2]
      : [],
  );
}

/** An impact as marked at a moment: where it lay then, and whether it had surely struck. */
export interface ImpactMark {
  readonly impact: Impact;
  readonly point: GeoPoint;
  /** Its age spans the moment: it may not have struck yet. */
  readonly uncertain: boolean;
}

/** Where an impact lay `ma` million years ago, between the steps around it; null on no plate. */
export function placeThen(data: Impacts, impact: Impact, ma: number): GeoPoint | null {
  return pointThen(impact.then, data, ma);
}

/**
 * How deep time shows the impacts: each around its time (`around`: from its youngest dated age
 * to its oldest, give or take `AROUND_MA`), or every one that may have struck by then (`struck`).
 */
export type ImpactsMode = 'around' | 'struck';
export const IMPACTS_MODES: readonly ImpactsMode[] = ['around', 'struck'];

/** How near its dated age a moment must be for an impact to show around its time, Ma. */
export const AROUND_MA = 2.5;
/** An impact dated only to a span wider than this, Ma, is marked as loosely dated. */
const WIDE_SPAN_MA = 10;

/**
 * The impacts to mark `ma` million years ago, where each lay then (or at `placeMa`, for a map of
 * another moment), largest first: around their time, or every one that may have struck by then.
 * Today's Earth (`today`) shows every one, those whose age is given in words only too.
 */
export function impactsAt(
  data: Impacts,
  ma: number,
  today = false,
  placeMa = ma,
  mode: ImpactsMode = 'struck',
): readonly ImpactMark[] {
  const marks: ImpactMark[] = [];
  for (const impact of data.impacts) {
    const { olderMa, youngerMa } = impact;
    if (olderMa === null || youngerMa === null) {
      if (!today) continue;
    } else if (mode === 'around' && !today) {
      if (ma < youngerMa - AROUND_MA || ma > olderMa + AROUND_MA) continue;
    } else if (olderMa < ma) continue;
    const point = placeThen(data, impact, placeMa);
    if (point === null) continue;
    // Around its time, an impact is uncertain when dated only loosely; by then, when it may not
    // have struck yet.
    const uncertain =
      olderMa !== null &&
      youngerMa !== null &&
      (mode === 'around' && !today ? olderMa - youngerMa > WIDE_SPAN_MA : youngerMa < ma);
    marks.push({ impact, point, uncertain });
  }
  return marks.sort((a, b) => (b.impact.diameterKm ?? 0) - (a.impact.diameterKm ?? 0));
}

/** As time plays, a strike is shown for craters at least this wide, km: every one whose width
 * is known (#314), a deposit without a crater not. */
export const STRIKE_MIN_KM = 0;

/**
 * When an impact is shown striking: the middle of its dated span. None for one dated only in
 * words or loosely (a span wider than `WIDE_SPAN_MA`): a strike at one moment would mislead.
 */
export function strikeMa(impact: Impact): number | null {
  const { olderMa, youngerMa } = impact;
  if (olderMa === null || youngerMa === null || olderMa - youngerMa > WIDE_SPAN_MA) return null;
  return (olderMa + youngerMa) / 2;
}

/**
 * The great impacts whose strike falls as time runs from `fromMa` towards today to `toMa`
 * (`fromMa` older, inclusive of `toMa`, exclusive of `fromMa`), in the order they struck.
 */
export function strikesPassed(
  data: Impacts,
  fromMa: number,
  toMa: number,
  minKm = STRIKE_MIN_KM,
): readonly Impact[] {
  if (!(fromMa > toMa)) return [];
  return data.impacts
    .filter((impact) => {
      const at = strikeMa(impact);
      return (
        impact.diameterKm !== null &&
        impact.diameterKm >= minKm &&
        at !== null &&
        at < fromMa &&
        at >= toMa
      );
    })
    .sort((a, b) => (strikeMa(b) ?? 0) - (strikeMa(a) ?? 0));
}

const KIND_NAMES: Readonly<Record<ImpactKind, string>> = {
  hypervelocity: 'Impact crater',
  crater: 'Impact crater',
  deposit: 'Impact deposit',
};

/** What was found there that says a meteorite made it. */
const KNOWN_BY: Readonly<Record<ImpactKind, string | null>> = {
  hypervelocity: 'Shock metamorphism found in its rocks',
  crater: 'Meteorite fragments found',
  deposit: null,
};

/** Said in deep time, where they strike as it plays: the craters found are a floor (#314). */
const FOUND_ONLY =
  ' These are the craters found: erosion, burial and the sinking of old sea floor have erased most of those that struck, so far more hit than are shown.';

/** What the layer says of the impacts marked at a moment. */
export function impactsText(
  data: Impacts,
  marks: readonly ImpactMark[],
  ma: number | null,
  mode: ImpactsMode = 'struck',
): string {
  const left =
    data.leftOut.length === 0
      ? ''
      : ` ${String(data.leftOut.length)} left out: ${data.leftOut.map((out) => `${out.name}, ${out.why}`).join('; ')}.`;
  if (ma === null) {
    return `${String(marks.length)} impact craters and deposits, from the Impact Earth Database, where they are today. Tap one for its details.${left}`;
  }
  const sure = marks.filter((mark) => !mark.uncertain).length;
  const maybe = marks.length - sure;
  if (mode === 'around') {
    if (marks.length === 0) {
      return `No impacts dated to within ${String(AROUND_MA)} million years of ${formatMa(ma)}.`;
    }
    const loose =
      maybe === 0
        ? ''
        : `; ${String(maybe)} of them dated only to a span of more than ${String(WIDE_SPAN_MA)} million years (dashed)`;
    return `Impacts around ${formatMa(ma)}: ${String(marks.length)} whose dated age falls within ${String(AROUND_MA)} million years of then, each where it lay${loose}. Ages as the Impact Earth Database gives them.${FOUND_ONLY}`;
  }
  const more =
    maybe === 0 ? '' : `, and ${String(maybe)} more may have (their ages span this moment)`;
  return `Impacts by ${formatMa(ma)}: ${String(sure)} had struck${more}, each where it lay then. Ages as the Impact Earth Database gives them.${FOUND_ONLY}`;
}

/** A crater's or deposit's details, for its card. */
export interface ImpactDetails {
  readonly title: string;
  readonly facts: readonly (readonly [string, string])[];
  readonly link: { readonly label: string; readonly href: string };
}

/** "Impact crater, Yucatán, Mexico, 180 km across.": what it is, as far as it is known. */
function whatItIs({ kind, region, country, diameterKm }: Impact): string {
  const size = diameterKm === null ? '' : `${diameterKm.toLocaleString('en')} km across`;
  return `${[KIND_NAMES[kind], region, country, size].filter((part) => part !== '').join(', ')}.`;
}

export function impactDetails(impact: Impact): ImpactDetails {
  const knownBy = KNOWN_BY[impact.kind];
  // Numbers alone are millions of years; words or a unit of its own are shown as they are.
  const inMa = /^[\d\s.,±<>≤~∼–-]+$/.test(impact.age);
  const age =
    impact.age === '' ? 'not given' : inMa ? `${impact.age} million years ago` : impact.age;
  return {
    title: impact.name,
    facts: [
      ['What', whatItIs(impact)],
      ['Age', age],
      ...(knownBy === null ? [] : [['Known by', knownBy] as const]),
      ...(impact.target === '' || impact.target === 'Not Applicable'
        ? []
        : [['Target rock', impact.target] as const]),
    ],
    link: {
      label: 'Impact Earth Database',
      href: `https://impact.uwo.ca/impact-craters/map/?crater_id=${String(impact.id)}`,
    },
  };
}
