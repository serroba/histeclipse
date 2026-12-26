/**
 * What the strip of global temperature under the years' slider shows, worked out apart from the
 * page (`temperatureStrip.ts` draws it): each global record in the years shown, the measured one
 * with its own 95% range (#537), the emissions paths past today, and what the caption says.
 */

import {
  completePoints,
  CORRIDOR_FROM,
  corridorOf,
  type HoloceneTemperature,
  type SeriesId,
} from '../../data/holoceneTemperature';
import type { WarmingSeries } from '../../data/warmingSeries';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { isAhead } from '../../time/present';
import { astronomicalYear, formatYear } from '../../time/year';
import {
  pathName,
  pathRow,
  PATHS_FROM,
  pathsSaid,
  temperaturePaths,
  type PathsPicked,
  type StripPaths,
} from './stripPaths';

/** The global records, newest first: the year's temperature is said from the first that has it. */
const GLOBAL: readonly { readonly id: SeriesId; readonly name: string }[] = [
  { id: 'hadcrut5', name: 'measured, HadCRUT5' },
  { id: 'pages2k', name: 'PAGES 2k' },
  { id: 'lgmr', name: 'Osman 2021' },
];

/** Where industry starts: the corridor is the band kept before it. */
export const INDUSTRY = 1750;

type Line = readonly (readonly [year: number, celsius: number])[];

/** What of a record is known by its range: [year, low, high], °C. */
type Range = readonly (readonly [year: number, low: number, high: number])[];

/** The record whose own 95% range is drawn and said: the measured one (#537). */
const RANGED: SeriesId = 'hadcrut5';

export interface TemperatureStripView {
  /** Each global record's [year, °C] within the years shown, oldest first. */
  readonly lines: readonly { readonly id: SeriesId; readonly points: Line }[];
  /** The measured record's own 95% range within the years shown, oldest first. */
  readonly measuredRange: Range;
  /** The years shown, astronomical. */
  readonly first: number;
  readonly last: number;
  /** The year shown, marked. */
  readonly year: number;
  /** The Holocene corridor, °C, where the years shown reach before industry; else null. */
  readonly corridor: { readonly low: number; readonly high: number } | null;
  /** The emissions paths' warming, where the years shown reach them and they have loaded. */
  readonly paths: StripPaths | null;
  /** What the caption says of the year shown. */
  readonly text: string;
}

/** The paths' warming, and which the reader follows and compares. */
export interface WarmingAhead {
  readonly series: WarmingSeries;
  readonly picks: PathsPicked;
}

/** `celsius` as the caption and the axis say it: signed, to a tenth. */
export function celsiusText(celsius: number): string {
  const tenths = Math.round(celsius * 10) / 10;
  if (tenths === 0) return '0.0 °C';
  return `${tenths > 0 ? '+' : '−'}${Math.abs(tenths).toFixed(1)} °C`;
}

/** A record's value in `year`, between its points; null outside them. */
function valueAt(points: Line, year: number): number | null {
  const after = points.findIndex(([at]) => at >= year);
  if (after < 0) return null;
  const [toYear, to] = points[after] ?? [year, 0];
  if (toYear === year) return to;
  if (after === 0) return null;
  const [fromYear, from] = points[after - 1] ?? [toYear, to];
  return from + ((to - from) * (year - fromYear)) / (toYear - fromYear);
}

/** The global temperature in `year`, against 1850–1900, from the newest record that has it. */
export function temperatureAt(
  data: HoloceneTemperature,
  year: number,
): {
  readonly celsius: number;
  readonly year: number;
  readonly record: string;
  /** The record's own 95% range that year: the measured record's, whose years each have one. */
  readonly range: { readonly low: number; readonly high: number } | null;
} | null {
  for (const { id, name } of GLOBAL) {
    const series = data.series.find((each) => each.id === id);
    if (series === undefined) continue;
    const rows = completePoints(series);
    const points = rows.map(([at, c]) => [at, c] as const);
    const latest = points.at(-1);
    const rangeIn = (at: number): { low: number; high: number } | null => {
      const [, , low = null, high = null] = rows.find(([each]) => each === at) ?? [];
      return id !== RANGED || low === null || high === null ? null : { low, high };
    };
    // Past the latest complete year measured, that year's.
    if (id === 'hadcrut5' && latest !== undefined && year > latest[0]) {
      return { celsius: latest[1], year: latest[0], record: name, range: rangeIn(latest[0]) };
    }
    const celsius = valueAt(points, year);
    if (celsius !== null) return { celsius, year, record: name, range: rangeIn(year) };
  }
  return null;
}

/** `celsius` to a hundredth, signed: as fine as the measured range, which is under a tenth now. */
function hundredths(celsius: number): string {
  return `${celsius < 0 ? '−' : '+'}${Math.abs(celsius).toFixed(2)}`;
}

/** What the caption says of `year`: a measured year with its own 95% range (#537). */
export function temperatureText(data: HoloceneTemperature, year: number): string {
  const at = temperatureAt(data, year);
  if (at === null) return 'Global temperature: not recorded this far back.';
  const when = formatYear(astronomicalYear(Math.round(at.year)));
  if (at.range !== null) {
    // Short enough for a phone: the 1850–1900 level is named on the strip itself.
    const { low, high } = at.range;
    return `Global temperature in ${when}: ${hundredths(at.celsius)} °C, 95% range ${hundredths(low)} to ${hundredths(high)} (${at.record})`;
  }
  return `Global temperature in ${when}: ${celsiusText(at.celsius)} against 1850–1900 (${at.record})`;
}

/**
 * What the caption says of a `year` past today: each path spoken of with its 20-year mean and
 * very likely range, named and said to be projected. Null where the paths give nothing.
 */
export function temperaturePathText({ series, picks }: WarmingAhead, year: number): string | null {
  const said = pathsSaid(picks).flatMap((id, index) => {
    const [at, mean, low, high] = pathRow(series.get(id) ?? [], year) ?? [];
    if (at === undefined || mean === undefined || low === undefined || high === undefined) {
      return [];
    }
    const range = `${index === 0 ? 'very likely ' : ''}${low.toFixed(1)}–${high.toFixed(1)}`;
    return [{ at, text: `${pathName(id)}: ${celsiusText(mean)} (${range})` }];
  });
  const [first] = said;
  if (first === undefined) return null;
  const when = formatYear(astronomicalYear(first.at));
  const paths = said.map(({ text }) => text).join(' · ');
  // Short enough for a phone: the 1850–1900 level is named on the strip itself.
  return `Global temperature in ${when}, ${paths} · projected 20-year mean${said.length > 1 ? 's' : ''}`;
}

/** The measured record's own 95% range in the years `first` to `last`, one either side of them. */
function measuredRange(data: HoloceneTemperature, first: number, last: number): Range {
  const series = data.series.find(({ id }) => id === RANGED);
  if (series === undefined) return [];
  return completePoints(series).flatMap(([at, , low, high]) =>
    low === null || high === null || at < first - 1 || at > last + 1 ? [] : [[at, low, high]],
  );
}

/**
 * What the strip shows of `data` for the years `first` to `last`, at `year`; with the paths'
 * warming, how it carries on past today.
 */
export function temperatureView(
  data: HoloceneTemperature,
  first: number,
  last: number,
  year: number,
  ahead: WarmingAhead | null = null,
): TemperatureStripView {
  const lines = GLOBAL.flatMap(({ id }) => {
    const series = data.series.find((each) => each.id === id);
    if (series === undefined) return [];
    const all = completePoints(series);
    // One point either side of the years shown, so the line reaches their edges.
    const inside = all.findIndex(([at]) => at >= first);
    if (inside < 0) return [];
    const from = Math.max(0, inside - 1);
    const to = all.findIndex(([at]) => at > last);
    const points = all.slice(from, to < 0 ? all.length : to + 1).map(([at, c]) => [at, c] as const);
    return points.length < 2 ? [] : [{ id, points }];
  }).reverse();
  return {
    lines,
    measuredRange: measuredRange(data, first, last),
    first,
    last,
    year,
    corridor: first < INDUSTRY && last > CORRIDOR_FROM ? corridorOf(data) : null,
    paths: ahead && temperaturePaths(ahead.series, first, last, ahead.picks),
    text:
      (ahead !== null && isAhead(year) ? temperaturePathText(ahead, year) : null) ??
      temperatureText(data, year),
  };
}

/**
 * What the strip shows for the view: with Temperature on, on Earth's globe in the years, the
 * records asked for and, once loaded, their view of the years shown; else nothing. The paths'
 * warming is asked for where the years shown reach the paths, and joins once it has loaded.
 */
export function temperatureShown(
  state: Pick<ViewState, 'layers' | 'mode' | 'ma' | 'time' | 'climate'>,
  records: Pick<LoadOnce<HoloceneTemperature>, 'want' | 'value'>,
  shown: { readonly first: number; readonly last: number },
  warming: Pick<LoadOnce<WarmingSeries>, 'want' | 'value'>,
): TemperatureStripView | null {
  if (!state.layers.has('temperature') || state.mode !== 'globe' || state.ma !== null) return null;
  records.want();
  if (shown.last > PATHS_FROM) warming.want();
  const loaded = records.value();
  const series = shown.last > PATHS_FROM ? warming.value() : null;
  const { scenario: picked, compare } = state.climate;
  return (
    loaded &&
    temperatureView(
      loaded,
      shown.first,
      shown.last,
      state.time.date.year,
      series && { series, picks: { picked, compare } },
    )
  );
}

/**
 * The strip's scale: its lowest and highest °C, with 0 (1850–1900), the corridor and every path's
 * range in it, so the scale stays put whichever path is picked.
 */
export function stripRange(view: TemperatureStripView): { low: number; high: number } {
  const values = [
    ...view.lines.flatMap(({ points }) => points.map(([, c]) => c)),
    ...view.measuredRange.flatMap(([, low, high]) => [low, high]),
  ];
  const corridor = view.corridor === null ? [] : [view.corridor.low, view.corridor.high];
  const paths = view.paths === null ? [] : [view.paths.low, view.paths.high];
  const low = Math.min(0, ...values, ...corridor, ...paths);
  const high = Math.max(0, ...values, ...corridor, ...paths);
  const pad = Math.max(0.1, (high - low) * 0.08);
  return { low: low - pad, high: high + pad };
}
