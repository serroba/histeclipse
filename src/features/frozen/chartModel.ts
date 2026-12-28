/**
 * The charts of ice and snow (#529), worked out apart from the page: four, one under the other on
 * the same years, each on an axis of its own that holds zero; each line's value in the year
 * shown; and what the land ice gained or lost that year.
 */

import type { IceChartId, IceLine, IceRecords } from '../../data/iceRecords';

export const CHART_WIDTH = 1000;
export const CHART_HEIGHT = 200;

interface IceKey {
  readonly id: string;
  readonly name: string;
  /** Its value in the year shown, or its nearest year's, named; a dash before the record. */
  readonly value: string;
}

export interface IceChart {
  readonly id: IceChartId | 'sheets';
  readonly title: string;
  readonly unit: string;
  readonly lines: readonly { readonly id: string; readonly d: string; readonly band?: string }[];
  readonly zeroY: number;
  readonly key: readonly IceKey[];
}

export interface IceView {
  readonly first: number;
  readonly last: number;
  readonly charts: readonly IceChart[];
  readonly sheets: IceChart;
  /** Where the year shown is; null outside the records. */
  readonly cursorX: number | null;
  /** What the ice sheets and the glaciers gained or lost in the year shown. */
  readonly text: string;
}

/** A number as the panel says it: a true minus, thousands apart, one decimal under 100. */
function said(value: number): string {
  const size = Math.abs(value);
  const text = size < 100 ? size.toFixed(1) : Math.round(size).toLocaleString('en');
  return `${value < 0 && Number(size.toFixed(1)) > 0 ? '−' : ''}${text}`;
}

/** A line's value in `year`, else that of the last year before it that has one. */
export function valueIn(line: IceLine, year: number): string {
  const row = line.rows.findLast(([at, value]) => at <= year && value !== null);
  if (row?.[1] === undefined || row[1] === null) return '–';
  return row[0] === year ? said(row[1]) : `${said(row[1])} (${String(row[0])})`;
}

/** What the land ice gained or lost in `year`; past the last year measured, that one. */
export function landIceText({ rates }: IceRecords, year: number): string {
  const last = Math.max(...rates.map(({ years }) => years.at(-1)?.[0] ?? -Infinity));
  const at = Math.min(year, last);
  const parts = rates.flatMap(({ name, years }) => {
    const row = years.find(([each]) => each === at);
    if (row === undefined) return [];
    const [, gt, error] = row;
    const change = gt < 0 ? 'lost' : 'gained';
    return [
      `${name} ${change} ${String(Math.round(Math.abs(gt)))} ± ${String(Math.round(error))} Gt`,
    ];
  });
  return parts.length === 0
    ? 'The land ice’s records start in 1971.'
    : `In ${String(at)}: ${parts.join('; ')}.`;
}

function path(line: IceLine, spot: (year: number, value: number) => string): string {
  let pen = 'M';
  return line.rows
    .map(([year, value]) => {
      if (value === null) {
        pen = 'M';
        return '';
      }
      const drawn = `${pen}${spot(year, value)}`;
      pen = 'L';
      return drawn;
    })
    .join('');
}

// Keep the same horizontal scale as the four charts, even before either series starts.
function sheetChart({ sheets }: IceRecords, year: number, x: (year: number) => number): IceChart {
  const values = sheets.flatMap((sheet) =>
    sheet.rows.flatMap(([, mass, error]) => [mass - error, mass + error]),
  );
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values);
  const y = (mass: number) => ((high - mass) / (high - low)) * CHART_HEIGHT;
  const spot = (at: number, mass: number) => x(at).toFixed(1) + ',' + y(mass).toFixed(1);
  return {
    id: 'sheets',
    title: 'Ice sheets from each record’s start',
    unit: 'Gt',
    zeroY: y(0),
    lines: sheets.map(({ id, rows }) => ({
      id,
      d: 'M' + rows.map(([at, mass]) => spot(at, mass)).join('L'),
      band:
        'M' +
        [
          ...rows.map(([at, mass, error]) => spot(at, mass + error)),
          ...rows.toReversed().map(([at, mass, error]) => spot(at, mass - error)),
        ].join('L') +
        'Z',
    })),
    key: sheets.map(({ id, name, rows }) => {
      const row = rows.findLast(([at]) => at <= year);
      const value = row ? said(row[1]) + ' ± ' + said(row[2]) + ' (' + String(row[0]) + ')' : '–';
      return { id, name, value };
    }),
  };
}

export function iceView(records: IceRecords, year: number): IceView {
  const years = records.charts.flatMap(({ lines }) =>
    lines.flatMap(({ rows }) => rows.map(([at]) => at)),
  );
  const first = Math.min(...years);
  const last = Math.max(...years);
  const x = (at: number): number => ((at - first) / (last - first)) * CHART_WIDTH;
  return {
    first,
    last,
    cursorX: year < first || year > last ? null : x(year),
    text: landIceText(records, year),
    sheets: sheetChart(records, year, x),
    charts: records.charts.map(({ id, title, unit, lines }) => {
      const values = lines.flatMap(({ rows }) => rows.map(([, value]) => value ?? 0));
      const low = Math.min(0, ...values);
      const high = Math.max(0, ...values);
      const y = (value: number): number => ((high - value) / (high - low)) * CHART_HEIGHT;
      return {
        id,
        title,
        unit,
        zeroY: y(0),
        lines: lines.map((line) => ({
          id: line.id,
          d: path(line, (at, value) => `${x(at).toFixed(1)},${y(value).toFixed(1)}`),
        })),
        key: lines.map((line) => ({ id: line.id, name: line.name, value: valueIn(line, year) })),
      };
    }),
  };
}
