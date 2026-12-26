/**
 * The charts of the ocean's heat (#527), worked out apart from the page: how much the picked
 * layer of the sea held each year, a line and its range an analysis; and under it, on the same
 * years, how much more the Earth took in than it gave back. Each value in the year shown, and
 * where the heat gained since 1971 went.
 */

import type { HeatLine, HeatPart, HeatRow, OceanHeatRecord } from '../../data/oceanHeatRecord';

export const CHART_WIDTH = 1000;
export const HEAT_HEIGHT = 200;
export const IMBALANCE_HEIGHT = 100;

const PART_NAMES: Readonly<Record<HeatPart, string>> = {
  ocean: 'Ocean',
  land: 'Land',
  ice: 'Melting ice',
  air: 'Air',
};

export interface HeatView {
  readonly first: number;
  readonly last: number;
  /** Where the year shown is; null outside the records. */
  readonly cursorX: number | null;
  readonly text: string;
  readonly heat: {
    readonly title: string;
    readonly zeroY: number;
    readonly lines: readonly {
      readonly id: string;
      readonly name: string;
      /** The line, and the range around it. */
      readonly d: string;
      readonly range: string;
      /** Its value in the year shown, or its nearest year's, named; a dash before the record. */
      readonly value: string;
    }[];
  };
  readonly gone: {
    readonly title: string;
    readonly parts: readonly {
      readonly id: HeatPart;
      readonly name: string;
      readonly share: number;
      readonly percent: string;
    }[];
  };
  readonly imbalance: {
    /** A bar a year, as one path. */
    readonly bars: string;
    readonly value: string;
  };
}

/** The last row up to `year`; undefined before the first. */
function upTo<Row extends { readonly year: number }>(
  rows: readonly Row[],
  year: number,
): Row | undefined {
  return rows.findLast((row) => row.year <= year);
}

/** A value with its sign, and its year where that is not the one shown. */
function signed(value: number, digits: number, at: number, year: number, range = ''): string {
  const size = Math.abs(value).toFixed(digits);
  const sign = Number(size) === 0 ? '' : value < 0 ? '−' : '+';
  return `${sign}${size}${range}${at === year ? '' : ` (${String(at)})`}`;
}

/** The layer as the panel says it: `the top 2,000 m`. */
function depthWords(layer: string): string {
  const depth = /(\d+) m$/.exec(layer)?.[1];
  return depth === undefined ? layer : `the top ${Number(depth).toLocaleString('en')} m`;
}

/** What the first analysis has for the year shown, and what the satellites measured in it. */
export function heatText(record: OceanHeatRecord, layer: string, year: number): string {
  const line = record.lines.find((each) => each.layer === layer);
  if (line === undefined) return '';
  const row = upTo(line.rows, year);
  if (row === undefined) return `The yearly record starts in ${String(line.rows[0]?.year)}.`;
  const than = row.value < 0 ? 'less' : 'more';
  const held = `In ${String(row.year)}, ${depthWords(layer)} held ${Math.abs(row.value).toFixed(0)} ZJ ${than} heat than its 2006–2015 average (${line.name}).`;
  const net = record.imbalance.find((each) => each.year === row.year)?.value;
  if (net === undefined) return held;
  return `${held} Earth took in ${Math.abs(net).toFixed(1)} W/m² ${net < 0 ? 'less' : 'more'} than it gave back.`;
}

export function heatView(record: OceanHeatRecord, layer: string, year: number): HeatView {
  const lines: readonly HeatLine[] = record.lines.filter((each) => each.layer === layer);
  const rows = lines.flatMap((line) => line.rows);
  const first = Math.min(...rows.map((row) => row.year));
  const last = Math.max(...rows.map((row) => row.year));
  const width = CHART_WIDTH / (last - first + 1);
  /** The middle of a year. */
  const x = (at: number): number => (at - first + 0.5) * width;
  const top = Math.max(0, ...rows.map((row) => row.high));
  const foot = Math.min(0, ...rows.map((row) => row.low));
  const y = (value: number): number => ((top - value) / (top - foot)) * HEAT_HEIGHT;
  const along = (all: readonly HeatRow[], of: (row: HeatRow) => number): string =>
    all.map((row) => `${x(row.year).toFixed(1)},${y(of(row)).toFixed(1)}`).join('L');

  const most = Math.max(...record.imbalance.map(({ value }) => value));
  const net = upTo(record.imbalance, year);
  return {
    first,
    last,
    cursorX: year < first || year > last ? null : x(year),
    text: heatText(record, layer, year),
    heat: {
      title: `Heat in ${depthWords(layer)}, ZJ against 2006–2015`,
      zeroY: y(0),
      lines: lines.map((line) => {
        const row = upTo(line.rows, year);
        return {
          id: line.id.split('-')[0] ?? line.id,
          name: line.name,
          d: `M${along(line.rows, (each) => each.value)}`,
          range: `M${along(line.rows, (each) => each.high)}L${along(line.rows.toReversed(), (each) => each.low)}Z`,
          value:
            row === undefined
              ? '–'
              : signed(row.value, 0, row.year, year, ` ± ${((row.high - row.low) / 2).toFixed(0)}`),
        };
      }),
    },
    gone: {
      title: `Where the heat gained from 1971 to ${String(record.gone.year)} went`,
      parts: record.gone.shares.map(({ id, share }) => ({
        id,
        name: PART_NAMES[id],
        share,
        percent: `${String(Math.round(share * 100))}%`,
      })),
    },
    imbalance: {
      bars: record.imbalance
        .map(({ year: at, value }) => {
          const height = (Math.max(0, value) / most) * IMBALANCE_HEIGHT;
          const left = (x(at) - width * 0.4).toFixed(1);
          return `M${left},${String(IMBALANCE_HEIGHT)}v${(-height).toFixed(1)}h${(width * 0.8).toFixed(1)}v${height.toFixed(1)}z`;
        })
        .join(''),
      value: net === undefined ? '–' : signed(net.value, 1, net.year, year),
    },
  };
}
