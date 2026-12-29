/**
 * What the strip of global temperature under the years' slider shows, worked out apart from the
 * page (`temperatureStrip.ts` draws it): each global record in the years shown with its own 95%
 * range (#537), the emissions paths past today, and what the caption says.
 */

import {
  completePoints,
  CORRIDOR_FROM,
  corridorOf,
  drawnPoints,
  rangedPoints,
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
} from '../../ui/stripPaths';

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

export interface TemperatureStripView {
  /** Each global record's [year, °C] within the years shown, oldest first. */
  readonly lines: readonly { readonly id: SeriesId; readonly points: Line }[];
  /**
   * Each record's own 95% range within the years shown (#537), in the lines' order. Those of the
   * reconstructions stop where measurement takes over, as in the ice ages' chart (#1543).
   */
  readonly ranges: readonly { readonly id: SeriesId; readonly points: Range }[];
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
  /** The record's own 95% range then, between its points as the temperature is (#537). */
  readonly range: { readonly low: number; readonly high: number } | null;
  /** Measured, or worked out from tree rings, sediments and the like. */
  readonly measured: boolean;
} | null {
  for (const { id, name } of GLOBAL) {
    const series = data.series.find((each) => each.id === id);
    if (series === undefined) continue;
    const rows = completePoints(series);
    const points = rows.map(([at, c]) => [at, c] as const);
    const latest = points.at(-1);
    const ranged = rangedPoints(rows);
    const measured = id === 'hadcrut5';
    const rangeIn = (at: number): { low: number; high: number } | null => {
      const low = valueAt(
        ranged.map(([each, , least]) => [each, least]),
        at,
      );
      const high = valueAt(
        ranged.map(([each, , , most]) => [each, most]),
        at,
      );
      return low === null || high === null ? null : { low, high };
    };
    // Past the latest complete year measured, that year's.
    if (measured && latest !== undefined && year > latest[0]) {
      const [at, celsius] = latest;
      return { celsius, year: at, record: name, range: rangeIn(at), measured };
    }
    const celsius = valueAt(points, year);
    if (celsius !== null) return { celsius, year, record: name, range: rangeIn(year), measured };
  }
  return null;
}

/** `celsius` to a hundredth, signed: as fine as the measured range, which is under a tenth now. */
function hundredths(celsius: number): string {
  return `${celsius < 0 ? '−' : '+'}${Math.abs(celsius).toFixed(2)}`;
}

/** `celsius` to a tenth, signed: as fine as a reconstruction is, sure to a few tenths at best. */
function tenths(celsius: number): string {
  return celsiusText(celsius).replace(' °C', '');
}

/** What the caption says of `year`, with the record's own 95% range (#537). */
export function temperatureText(data: HoloceneTemperature, year: number): string {
  const at = temperatureAt(data, year);
  if (at === null) return 'Global temperature: not recorded this far back.';
  const when = formatYear(astronomicalYear(Math.round(at.year)));
  if (at.range !== null) {
    // Short enough for a phone: the 1850–1900 level is named on the strip itself.
    const { low, high } = at.range;
    const said = at.measured ? hundredths : tenths;
    return `Global temperature in ${when}: ${said(at.celsius)} °C, 95% range ${said(low)} to ${said(high)} (${at.record})`;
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

/** Those of `points` from `first` to `last`, and one either side so that they reach the edges. */
function around<P extends readonly [number, ...unknown[]]>(
  points: readonly P[],
  first: number,
  last: number,
): readonly P[] {
  const inside = points.findIndex(([at]) => at >= first);
  if (inside < 0) return [];
  const to = points.findIndex(([at]) => at > last);
  return points.slice(Math.max(0, inside - 1), to < 0 ? points.length : to + 1);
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
  // Oldest first, so the measured line is drawn over the rest.
  const records = GLOBAL.flatMap(
    ({ id }) => data.series.find((each) => each.id === id) ?? [],
  ).reverse();
  const lines = records.flatMap((series) => {
    const points = around(completePoints(series), first, last).map(([at, c]) => [at, c] as const);
    return points.length < 2 ? [] : [{ id: series.id, points }];
  });
  const ranges = records.flatMap((series) => {
    const points = around(rangedPoints(drawnPoints(series)), first, last).map(
      ([at, , low, high]) => [at, low, high] as const,
    );
    return points.length < 2 ? [] : [{ id: series.id, points }];
  });
  return {
    lines,
    ranges,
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
    ...view.ranges.flatMap(({ points }) => points.flatMap(([, low, high]) => [low, high])),
  ];
  const corridor = view.corridor === null ? [] : [view.corridor.low, view.corridor.high];
  const paths = view.paths === null ? [] : [view.paths.low, view.paths.high];
  const low = Math.min(0, ...values, ...corridor, ...paths);
  const high = Math.max(0, ...values, ...corridor, ...paths);
  const pad = Math.max(0.1, (high - low) * 0.08);
  return { low: low - pad, high: high + pad };
}
