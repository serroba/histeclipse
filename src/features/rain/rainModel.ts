/**
 * What Rain, drought and heat says (#530), worked out apart from the page: the map picked in
 * words, the trend at the place picked, and the chart of the years behind the map.
 */

import type { RainMapId } from '../../data/rainMaps';
import { HEAT_SCALE, trendOf, WATER_SCALE, type TrendScale } from '../../data/trendColours';
import type { GeoPoint } from '../../state/viewState';
import type { RainLine, RainRecord } from './records';

export const CHART_WIDTH = 1000;
export const CHART_HEIGHT = 200;

/** How each map is named, measured and said. */
interface Wording {
  readonly group: string;
  readonly label: string;
  readonly scale: TrendScale;
  readonly unit: string;
  readonly ends: readonly [falling: string, rising: string];
  readonly digits: number;
  /** Where its mean is taken over. */
  readonly over: string;
  readonly chart: string;
  /** The unit of the chart's values, after the number. */
  readonly chartUnit: string;
  readonly credit: string;
}

const RAIN = {
  group: 'Rain and snow in a year',
  scale: WATER_SCALE,
  unit: 'mm a year, per decade',
  ends: ['drier', 'wetter'],
  digits: 1,
  chart: 'Rain and snow on land, against 1981–2010',
  chartUnit: ' mm',
  credit: 'GPCC ([DWD, 2025](gpcc2025)); GPCP v2.3 ([NOAA](gpcpV23)).',
} as const;

const EXTREMES = {
  group: 'Extreme days',
  over: 'Land with enough stations',
  credit: 'HadEX3 ([Dunn et al. 2020](hadex3)), Met Office.',
} as const;

export const WORDING: Readonly<Record<RainMapId, Wording>> = {
  'gpcc-1951': { ...RAIN, label: 'GPCC, since 1951', over: 'Land' },
  'gpcc-1980': { ...RAIN, label: 'GPCC, since 1980', over: 'Land' },
  'gpcp-1980': { ...RAIN, label: 'GPCP, since 1980', over: 'Land and sea' },
  wettest: {
    ...EXTREMES,
    label: 'Wettest day of the year',
    scale: WATER_SCALE,
    unit: 'mm, per decade',
    ends: ['less rain', 'more rain'],
    digits: 1,
    chart: 'The year’s wettest day, against 1961–1990',
    chartUnit: ' mm',
  },
  hottest: {
    ...EXTREMES,
    label: 'Hottest day of the year',
    scale: HEAT_SCALE,
    unit: '°C, per decade',
    ends: ['cooler', 'hotter'],
    digits: 2,
    chart: 'The year’s hottest day, against 1961–1990',
    chartUnit: ' °C',
  },
  drought: {
    group: 'Drought',
    label: 'Drought index (SPEI)',
    scale: WATER_SCALE,
    unit: 'index points, per decade',
    ends: ['drier', 'wetter'],
    digits: 2,
    over: 'Land',
    chart: 'Share of the land in drought',
    chartUnit: '%',
    credit: 'SPEIbase v2.10 ([Beguería et al. 2024](speibase)), CSIC.',
  },
};

/** A size and which way it goes: "6.8 mm a year wetter". */
function change(id: RainMapId, value: number): string {
  const { unit, ends, digits } = WORDING[id];
  const size = Math.abs(value).toFixed(digits);
  return `${size} ${unit.replace(/,? per decade$/, '')} ${value < 0 ? ends[0] : ends[1]}`;
}

/** The least-squares slope of the years both lines have within the period, per decade. */
export function trendPerDecade(line: RainLine, [first, last]: readonly [number, number]): number {
  const rows = line.years.flatMap((year, index) => {
    const value = line.values[index];
    return value === undefined || year < first || year > last ? [] : [[year, value] as const];
  });
  const meanYear = rows.reduce((sum, [year]) => sum + year, 0) / rows.length;
  const mean = rows.reduce((sum, [, value]) => sum + value, 0) / rows.length;
  const covariance = rows.reduce(
    (sum, [year, value]) => sum + (year - meanYear) * (value - mean),
    0,
  );
  const variance = rows.reduce((sum, [year]) => sum + (year - meanYear) ** 2, 0);
  return (10 * covariance) / variance;
}

/** The two rain records against each other, on the same land: they need not agree. */
function compared({ id, lines, period }: RainRecord): string {
  if (id !== 'gpcc-1980' && id !== 'gpcp-1980') return '';
  const each = lines.map(
    (line) => `${line.id.toUpperCase()} ${change(id, trendPerDecade(line, period))}`,
  );
  return ` The two records differ: on the same land, ${each.join(', ')}.`;
}

/** The map in words: where, when, how much on average, and how much of it is a clear trend. */
export function mapWords(record: RainRecord): string {
  const { id, period, mean, significantShare } = record;
  const years = `${String(period[0])}–${String(period[1])}`;
  const share = String(Math.round(significantShare * 100));
  return `${WORDING[id].over}, ${years}: on average ${change(id, mean)} each decade. The trend is clear on ${share}% of it; the rest is faded.${compared(record)}`;
}

/** An image's bytes, RGBA, row by row from the north. */
export interface Packed {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

/** The trend at a place, from the map's nearest point. */
export function placeWords(record: RainRecord, packed: Packed, place: GeoPoint): string {
  const row = Math.round(((90 - place.latitude) / 180) * (packed.height - 1));
  const column = Math.round(((place.longitude + 180) / 360) * (packed.width - 1));
  const at = (row * packed.width + column) * 4;
  const [byte = 0, , clear = 0, known = 0] = packed.data.subarray(at, at + 4);
  if (known === 0) return 'At the place picked: no data.';
  // The colours stop at the bound: a trend at either end may be larger.
  const least = byte === 0 || byte === 255 ? 'at least ' : '';
  const trend = change(record.id, trendOf(byte, record.bound));
  return `At the place picked: ${least}${trend} each decade, ${clear > 127 ? 'a clear trend' : 'not a clear trend'}.`;
}

interface RainKey {
  readonly id: RainLine['id'];
  readonly name: string;
  readonly value: string;
}

export interface RainChart {
  readonly title: string;
  readonly first: number;
  readonly last: number;
  readonly lines: readonly { readonly id: RainLine['id']; readonly d: string }[];
  readonly zeroY: number;
  /** The years the map's trend is taken over, as the chart's band. */
  readonly band: readonly [from: number, to: number];
  /** Where the year shown is; null outside the records. */
  readonly cursorX: number | null;
  readonly key: readonly RainKey[];
}

/** A line's value in `year`, else its last before it, with its year; a dash before the record. */
function valueIn({ years, values }: RainLine, year: number, id: RainMapId): string {
  const index = years.findLastIndex((each) => each <= year);
  const [value, at] = [values[index], years[index]];
  if (value === undefined || at === undefined) return '–';
  const digits = id === 'drought' ? 0 : WORDING[id].digits;
  const size = Math.abs(value).toFixed(digits);
  // A share has no sign; an amount against a baseline says which side of it.
  const sign = id === 'drought' || Number(size) === 0 ? '' : value < 0 ? '−' : '+';
  const said = `${sign}${size}${WORDING[id].chartUnit}`;
  return at === year ? said : `${said} (${String(at)})`;
}

export function rainChart(record: RainRecord, year: number): RainChart {
  const { id, lines, period } = record;
  const years = lines.flatMap((line) => line.years);
  const values = lines.flatMap((line) => line.values);
  const [first, last] = [Math.min(...years), Math.max(...years)];
  const [low, high] = [Math.min(0, ...values), Math.max(0, ...values)];
  const x = (at: number): number => ((at - first) / (last - first)) * CHART_WIDTH;
  const y = (value: number): number => ((high - value) / (high - low)) * CHART_HEIGHT;
  return {
    title: WORDING[id].chart,
    first,
    last,
    zeroY: y(0),
    band: [x(period[0]), x(period[1])],
    cursorX: year < first || year > last ? null : x(year),
    lines: lines.map((line) => ({
      id: line.id,
      d: line.values
        .map((value, index) => `${x(line.years[index] ?? first).toFixed(1)},${y(value).toFixed(1)}`)
        .map((spot, index) => `${index === 0 ? 'M' : 'L'}${spot}`)
        .join(''),
    })),
    key: lines.map((line) => ({ id: line.id, name: line.name, value: valueIn(line, year, id) })),
  };
}
