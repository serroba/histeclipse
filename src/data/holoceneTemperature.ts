/**
 * Temperature from 800,000 years ago to now (`public/data/holocene-temperature.json`, #453): the
 * four records the Planetary Health Check 2026 draws its Figure 1 from, written by the pipeline's
 * `holocene-temperature` command. Three are global means against 1850–1900; EPICA Dome C is
 * Antarctic, against its own last 1,000 years, and is kept apart rather than rescaled.
 *
 * The chart spreads time over three panels, as the report's figure does: the ice ages, the
 * Holocene, and the industrial era, each linear in its own span. The Holocene corridor is the
 * band global temperature kept in the last 10,000 years before industry, in the reanalysis that
 * covers it (Osman et al. 2021): computed here, not drawn by hand.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER_ADDED } from './header';
import { column } from '../util/column';

const Point = v.tuple([
  column('year', v.number()),
  column('median', v.number()),
  column('low', v.nullable(v.number())),
  column('high', v.nullable(v.number())),
]);

const SeriesSchema = v.strictObject({
  id: v.picklist(['epica', 'lgmr', 'pages2k', 'hadcrut5']),
  name: v.string(),
  scope: v.picklist(['antarctic', 'global']),
  baseline: v.string(),
  credit: v.string(),
  source: v.string(),
  note: v.optional(v.string()),
  /** The file's last year, which may be incomplete when it was downloaded. */
  lastYear: v.optional(v.number()),
  /** [year (astronomical, so 1 BCE is 0), median °C, low, high], oldest first. */
  points: v.array(Point),
});

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const TemperatureSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER_ADDED,
  baseline: v.string(),
  series: v.array(SeriesSchema),
});

export type TemperatureSeries = v.InferOutput<typeof SeriesSchema>;
export type SeriesId = TemperatureSeries['id'];
export type HoloceneTemperature = v.InferOutput<typeof TemperatureSchema>;
type Point = TemperatureSeries['points'][number];

export async function loadHoloceneTemperature(
  url: string,
  fetchJson: Fetch,
): Promise<HoloceneTemperature> {
  return getJson(fetchJson, url, TemperatureSchema);
}

/** A span of time on the chart, and the share of its width it takes. */
export interface Panel {
  readonly from: number;
  readonly to: number;
  readonly share: number;
  readonly name: string;
  /**
   * How long the chart takes to draw it, ms (#475): the globe follows the line, so the ice ages
   * go slowly enough for their maps to come and their swings to be seen.
   */
  readonly ms: number;
}

export const PANELS: readonly Panel[] = [
  { from: -800_000, to: -20_000, share: 0.32, name: 'Ice ages', ms: 12_000 },
  { from: -20_000, to: 1750, share: 0.4, name: 'Holocene', ms: 7000 },
  { from: 1750, to: 2030, share: 0.28, name: 'Industrial era', ms: 3000 },
];

/** How long the line takes to cross the chart, ms. */
export const DRAW_MS = PANELS.reduce((sum, panel) => sum + panel.ms, 0);

/** How far across the chart the line has reached `ms` after it started, 0 to 1. */
export function reachedAt(ms: number): number {
  let left = 0;
  let start = 0;
  for (const panel of PANELS) {
    if (ms < start + panel.ms) return left + (panel.share * Math.max(0, ms - start)) / panel.ms;
    left += panel.share;
    start += panel.ms;
  }
  return 1;
}

/** When the line reaches `x` across the chart, ms: `reachedAt` read back, so a reader can set it. */
export function msAt(x: number): number {
  let left = 0;
  let start = 0;
  for (const panel of PANELS) {
    if (x < left + panel.share) return start + (panel.ms * Math.max(0, x - left)) / panel.share;
    left += panel.share;
    start += panel.ms;
  }
  return DRAW_MS;
}

/** The temperatures the chart shows, °C. */
const T_MIN = -10;
const T_MAX = 4;

/** Where the corridor starts: 10,000 years before 1950. */
export const CORRIDOR_FROM = -8050;

/** Where `year` falls across the chart, 0 at its left edge to 1 at its right. */
export function xOf(year: number): number {
  let left = 0;
  for (const panel of PANELS) {
    if (year <= panel.to) {
      const within = Math.max(0, (year - panel.from) / (panel.to - panel.from));
      return left + within * panel.share;
    }
    left += panel.share;
  }
  return 1;
}

/** The year at `x` across the chart, 0 at its left edge to 1 at its right: `xOf` undone. */
export function yearOf(x: number): number {
  let left = 0;
  let end = 0;
  for (const panel of PANELS) {
    if (x <= left + panel.share) {
      const within = Math.max(0, (x - left) / panel.share);
      return panel.from + within * (panel.to - panel.from);
    }
    left += panel.share;
    end = panel.to;
  }
  return end;
}

/** Where the moment `ma` (Ma before 1950) is on the chart's own clock, seconds (#1276). */
export function chartSecondsAt(ma: number): number {
  return msAt(xOf(1950 - ma * 1e6)) / 1000;
}

/** The moment, Ma before 1950, `seconds` along the chart's own clock: `chartSecondsAt` undone. */
export function maAtChartSeconds(seconds: number): number {
  return (1950 - yearOf(reachedAt(seconds * 1000))) / 1e6;
}

/** A year on the chart as its cursor names it: thousands of years ago, then BCE and CE. */
export function chartDateText(year: number): string {
  if (year < -9000) {
    const thousands = Math.round((1950 - year) / 1000);
    return `${thousands.toLocaleString('en')},000 years ago`;
  }
  if (year < 1) {
    const bce = 1 - year;
    const shown = bce < 100 ? Math.round(bce) : Math.round(bce / 100) * 100;
    return `${shown.toLocaleString('en')} BCE`;
  }
  if (year < 1700) return `${String(Math.max(1, Math.round(year / 100) * 100))} CE`;
  return String(Math.round(year));
}

/** Where `celsius` falls down the chart, 0 at its top to 1 at its foot. */
export function yOf(celsius: number): number {
  return (T_MAX - Math.min(T_MAX, Math.max(T_MIN, celsius))) / (T_MAX - T_MIN);
}

export function seriesOf(data: HoloceneTemperature, id: SeriesId): TemperatureSeries {
  const found = data.series.find((each) => each.id === id);
  if (found === undefined) throw new Error(`No ${id} series in the temperature data`);
  return found;
}

/** A series' points, without a last year the file marks as possibly incomplete. */
export function completePoints(series: TemperatureSeries): readonly Point[] {
  const { lastYear } = series;
  return lastYear === undefined ? series.points : series.points.filter(([y]) => y < lastYear);
}

/** A chart this wide, px, has room for the ticks and spans a narrow one leaves out. */
export const WIDE_CHART = 520;

/** Where measurement starts: the global reconstructions end there, under HadCRUT5 (#1543). */
export const MEASURED_FROM = 1850;

/**
 * Where each record ends on the chart (#1543): the Antarctic core, on its own zero and swinging
 * about twice as far, as the industrial era's panel starts; the global reconstructions as
 * measurement takes over. Past there they would run on beside a better record.
 */
const DRAWN_TO: Readonly<Record<SeriesId, number>> = {
  epica: PANELS[2]?.from ?? 1750,
  lgmr: MEASURED_FROM,
  pages2k: MEASURED_FROM,
  hadcrut5: Infinity,
};

/** A series' points as the chart draws them: complete, and only until a better record takes over. */
export function drawnPoints(series: TemperatureSeries): readonly Point[] {
  const end = DRAWN_TO[series.id];
  return completePoints(series).filter(([year]) => year <= end);
}

/**
 * A panel's name, and on a chart `width` px wide or more how long it spans (#1543): the scale
 * changes at each panel's edge, so a line's look changing there is the axis, not the climate.
 */
export function panelLabel(panel: Panel, width: number): string {
  if (width < WIDE_CHART) return panel.name;
  const years = panel.to - panel.from;
  const span =
    years >= 10_000 ? `${String(Math.round(years / 1000))}k years` : `${String(years)} years`;
  return `${panel.name} · ${span}`;
}

/** The band global temperature kept from `CORRIDOR_FROM` to industry, in the reanalysis. */
export function corridorOf(data: HoloceneTemperature): { low: number; high: number } {
  const values = seriesOf(data, 'lgmr')
    .points.filter(([year]) => year >= CORRIDOR_FROM)
    .map(([, median]) => median);
  return { low: Math.min(...values), high: Math.max(...values) };
}

/** The reanalysis' coldest, at the height of the last ice age. */
export function glacialLow(data: HoloceneTemperature): { year: number; celsius: number } {
  const [year, celsius] = seriesOf(data, 'lgmr').points.reduce((low, point) =>
    point[1] < low[1] ? point : low,
  );
  return { year, celsius };
}

/** The last complete year measured, and how far above 1850–1900 it was. */
export function latestYear(data: HoloceneTemperature): { year: number; celsius: number } {
  const points = completePoints(seriesOf(data, 'hadcrut5'));
  const last = points.at(-1);
  if (last === undefined) throw new Error('No complete year in HadCRUT5');
  return { year: last[0], celsius: last[1] };
}

/** An SVG path through the medians, in a `width` × `height` box. */
export function linePath(points: readonly Point[], width: number, height: number): string {
  return points
    .map(([year, median], index) => {
      const x = (xOf(year) * width).toFixed(1);
      const y = (yOf(median) * height).toFixed(1);
      return `${index === 0 ? 'M' : 'L'}${x} ${y}`;
    })
    .join('');
}

/** A point with its record's own range: year, median, low, high. */
export type RangedPoint = readonly [year: number, median: number, low: number, high: number];

/**
 * The points whose record says how sure it is of them (#537). Osman et al. measure every other
 * age against their bin at about 1850, so there each member is 0 and the range has no width: that
 * is the zero, not certainty, and it is left out.
 */
export function rangedPoints(points: readonly Point[]): readonly RangedPoint[] {
  return points.flatMap(([year, median, low, high]) =>
    low === null || high === null || low === high ? [] : [[year, median, low, high] as const],
  );
}

/** An SVG path round the range (low to high), where the series gives one; '' where none. */
export function bandPath(points: readonly Point[], width: number, height: number): string {
  const ranged = rangedPoints(points);
  if (ranged.length === 0) return '';
  const at = (year: number, celsius: number) =>
    `${(xOf(year) * width).toFixed(1)} ${(yOf(celsius) * height).toFixed(1)}`;
  const upper = ranged.map(([year, , , high]) => at(year, high));
  const lower = ranged.map(([year, , low]) => at(year, low)).reverse();
  return `M${[...upper, ...lower].join('L')}Z`;
}
