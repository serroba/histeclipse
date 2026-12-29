/**
 * Global sea level along the years' slider (#528), with the Sea level layer on: Kopp et al.'s
 * (2016) model since 1000 BCE, then the tide gauges and the satellites, each in its colour with
 * its range shaded, and the 1995–2014 level dashed. Its caption says the level in the year shown,
 * and which record says it. Past today it carries on as the emissions paths, as temperature and
 * carbon dioxide do. Dragged along, it takes the years there, as the slider does.
 */

import type { SeaPaths, SeaRecord, SeaRecordId, SeaYear } from '../../data/seaLevelYears';
import { pathColour } from '../../data/warmingTypes';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { isAhead } from '../../time/present';
import { astronomicalYear, formatYear } from '../../time/year';
import { curveDetail, projectedValue } from '../../ui/curveDetail';
import { element } from '../../ui/dom';
import { dragYears } from './stripDrag';
import {
  pathName,
  pathPoints,
  pathRow,
  PATHS_FROM,
  pathsSaid,
  seaLevelPaths,
  type PathsPicked,
  type StripPaths,
} from '../../ui/stripPaths';
import './seaLevelStrip.css';

const NS = 'http://www.w3.org/2000/svg';

/** The records, the one that speaks for a year first. */
const SAID: readonly { readonly id: SeaRecordId; readonly name: string }[] = [
  { id: 'noaa-lsa', name: 'satellites, NOAA' },
  { id: 'ar6-altimeter', name: 'satellites, IPCC AR6' },
  { id: 'ar6-tide-gauge', name: 'tide gauges, IPCC AR6' },
  { id: 'kopp2016', name: 'Kopp 2016' },
];

export interface SeaLevelStripView {
  /** Each record's years within the years shown, one either side, oldest record first. */
  readonly lines: readonly SeaRecord[];
  readonly first: number;
  readonly last: number;
  /** The year shown, marked. */
  readonly year: number;
  readonly paths: StripPaths | null;
  /** What the caption says of the year shown. */
  readonly text: string;
  readonly reading?: string;
}

/** The paths' sea level, and which the reader follows and compares. */
export interface SeaAhead {
  readonly paths: SeaPaths;
  readonly picks: PathsPicked;
}

/** `cm` as the caption and the axis say it: signed, whole. */
export function cmText(cm: number): string {
  const whole = Math.round(cm);
  return whole === 0 ? '0 cm' : `${whole > 0 ? '+' : '−'}${String(Math.abs(whole))} cm`;
}

/** A record in `year`, between its years; null outside them. */
function recordAt({ years }: SeaRecord, year: number): SeaYear | null {
  const after = years.findIndex((row) => row.year >= year);
  const to = years[after];
  if (to === undefined) return null;
  if (to.year === year) return to;
  const from = years[after - 1];
  if (from === undefined) return null;
  const share = (year - from.year) / (to.year - from.year);
  const mix = (a: number | null, b: number | null): number | null =>
    a === null || b === null ? null : a + (b - a) * share;
  return {
    year,
    level: from.level + (to.level - from.level) * share,
    low: mix(from.low, to.low),
    high: mix(from.high, to.high),
  };
}

/** What the caption says of `year`; past the last full year measured, that year's. */
export function seaLevelText(records: readonly SeaRecord[], year: number): string {
  const latest = records.find(({ id }) => id === 'noaa-lsa')?.years.at(-1)?.year ?? year;
  const at = Math.min(year, latest);
  const reading = seaReading(records, at);
  if (reading) {
    const { row, name } = reading;
    const when = formatYear(astronomicalYear(at));
    const range =
      row.low === null || row.high === null
        ? ''
        : `, ±${String(Math.max(1, Math.round((row.high - row.low) / 2)))}`;
    return `Sea level in ${when}: ${cmText(row.level)} against 1995–2014 (${name}${range})`;
  }
  return 'Sea level: these records start in 1000 BCE. The ice ages’ chart goes further back.';
}

function seaReading(records: readonly SeaRecord[], year: number) {
  for (const { id, name } of SAID) {
    const record = records.find((each) => each.id === id);
    const row = record && recordAt(record, year);
    if (row) return { row, name };
  }
  return null;
}

/** What the caption says of a `year` past today; null where the paths give nothing. */
export function seaLevelPathText({ paths, picks }: SeaAhead, year: number): string | null {
  const said = pathsSaid(picks).flatMap((id, index) => {
    const [at, median, low, high] = pathRow(paths.get(id) ?? [], year) ?? [];
    if (at === undefined || median === undefined || low === undefined || high === undefined) {
      return [];
    }
    const range = `${index === 0 ? 'likely ' : ''}${String(Math.round(low))}–${String(Math.round(high))}`;
    return [{ at, text: `${pathName(id)}: ${cmText(median)} (${range})` }];
  });
  const [first] = said;
  if (first === undefined) return null;
  const when = formatYear(astronomicalYear(first.at));
  return `Sea level in ${when}, ${said.map(({ text }) => text).join(' · ')} · projected`;
}

/** What the strip shows of `records` for the years `first` to `last`, at `year`. */
export function seaLevelView(
  records: readonly SeaRecord[],
  first: number,
  last: number,
  year: number,
  ahead: SeaAhead | null = null,
): SeaLevelStripView {
  const lines = records.flatMap(({ id, years }) => {
    const inside = years.findIndex((row) => row.year >= first);
    if (inside < 0) return [];
    const after = years.findIndex((row) => row.year > last);
    const kept = years.slice(Math.max(0, inside - 1), after < 0 ? years.length : after + 1);
    return kept.length < 2 ? [] : [{ id, years: kept }];
  });
  const paths = ahead && seaLevelPaths(ahead.paths, first, last, ahead.picks);
  const sample = seaReading(records, year)?.row;
  return {
    reading: projectedValue(paths, year, cmText) || (sample ? cmText(sample.level) : 'No reading'),
    lines,
    first,
    last,
    year,
    paths,
    text:
      (ahead !== null && isAhead(year) ? seaLevelPathText(ahead, year) : null) ??
      seaLevelText(records, year),
  };
}

/**
 * What the strip shows for the view: with Sea level on, on Earth's globe in the years, the
 * records asked for and, once loaded, their view of the years shown; else nothing. The paths are
 * asked for where the years shown reach them.
 */
export function seaLevelShown(
  state: Pick<ViewState, 'layers' | 'mode' | 'ma' | 'time' | 'climate'>,
  records: Pick<LoadOnce<readonly SeaRecord[]>, 'want' | 'value'>,
  shown: { readonly first: number; readonly last: number },
  ahead: Pick<LoadOnce<SeaPaths>, 'want' | 'value'>,
): SeaLevelStripView | null {
  if (!state.layers.has('sealevel') || state.mode !== 'globe' || state.ma !== null) return null;
  records.want();
  if (shown.last > PATHS_FROM) ahead.want();
  const loaded = records.value();
  const paths = shown.last > PATHS_FROM ? ahead.value() : null;
  const { scenario: picked, compare } = state.climate;
  return (
    loaded &&
    seaLevelView(
      loaded,
      shown.first,
      shown.last,
      state.time.date.year,
      paths && { paths, picks: { picked, compare } },
    )
  );
}

/**
 * The strip's scale, cm: every record's range, the 1995–2014 level and every path in it, so it
 * stays put whichever path is picked.
 */
export function seaLevelRange(view: SeaLevelStripView): { low: number; high: number } {
  const values = view.lines.flatMap(({ years }) =>
    years.flatMap(({ level, low, high }) => [level, low ?? level, high ?? level]),
  );
  const paths = view.paths === null ? [] : [view.paths.low, view.paths.high];
  const low = Math.min(0, ...values, ...paths);
  const high = Math.max(0, ...values, ...paths);
  const pad = Math.max(1, (high - low) * 0.08);
  return { low: low - pad, high: high + pad };
}

function svgNode(tag: string, attributes: Readonly<Record<string, string>>): SVGElement {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.setAttribute('vector-effect', 'non-scaling-stroke');
  return node;
}

/** The paths, the 1995–2014 level, then the records over them, in the strip's 1000 × 100 box. */
function stripParts(view: SeaLevelStripView): SVGElement[] {
  const { low, high } = seaLevelRange(view);
  const span = view.last - view.first || 1;
  const x = (year: number): number => ((year - view.first) / span) * 1000;
  const y = (cm: number): number => 100 - ((cm - low) / (high - low)) * 100;
  const spot = (year: number, cm: number): string => `${x(year).toFixed(1)},${y(cm).toFixed(1)}`;
  const zero = y(0).toFixed(1);
  const parts = [
    svgNode('line', { class: 'sea-level-zero', x1: '0', x2: '1000', y1: zero, y2: zero }),
  ];
  if (view.paths !== null) {
    const { lines, bands } = pathPoints(view.paths, { x, y });
    for (const { id, points } of bands) {
      parts.push(
        svgNode('polygon', {
          class: 'sea-level-range',
          'data-path': id,
          points,
          fill: pathColour(id),
        }),
      );
    }
    for (const { id, role, drawn } of lines) {
      parts.push(
        svgNode('polyline', {
          class: `sea-level-path is-${role}`,
          'data-path': id,
          points: drawn,
          stroke: pathColour(id),
        }),
      );
    }
  }
  for (const { id, years } of view.lines) {
    const ranged = years.flatMap(({ year, low: least, high: most }) =>
      least === null || most === null ? [] : [{ year, least, most }],
    );
    if (ranged.length > 1) {
      const points = [
        ...ranged.map(({ year, most }) => spot(year, most)),
        ...ranged.toReversed().map(({ year, least }) => spot(year, least)),
      ].join(' ');
      parts.push(svgNode('polygon', { class: `sea-level-range is-${id}`, points }));
    }
  }
  for (const { id, years } of view.lines) {
    const points = years.map(({ year, level }) => spot(year, level)).join(' ');
    parts.push(
      svgNode('polyline', { class: `sea-level-line is-${id}`, 'data-series': id, points }),
    );
  }
  return parts;
}

export interface SeaLevelStrip {
  readonly root: HTMLElement;
  /** Draw it for the years shown; null hides it. */
  render(view: SeaLevelStripView | null): void;
}

/** The strip; dragged along, `onYear` hears the year under the pointer. */
export function createSeaLevelStrip(
  onYear: (year: number) => void,
  why?: HTMLElement,
): SeaLevelStrip {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'sea-level-chart');
  svg.setAttribute('viewBox', '0 0 1000 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const cursor = element('span', { class: 'sea-level-cursor' });
  const zero = element('span', { class: 'sea-level-tick' }, '1995–2014');
  const plot = element('div', { class: 'sea-level-plot' }, svg, cursor, zero);
  const label = element('span', { 'data-testid': 'sea-level-label' });
  const root = element(
    'div',
    { class: 'sea-level-strip', 'data-testid': 'sea-level-strip', role: 'group', hidden: '' },
    plot,
    element('span', { class: 'sea-level-caption' }, label, ...(why === undefined ? [] : [why])),
  );
  let shown: SeaLevelStripView | null = null;
  const reading = curveDetail(root, 'Sea level');
  let drawn = '';
  dragYears(plot, () => shown, onYear);
  return {
    root,
    render(view) {
      const empty = view === null || (view.lines.length === 0 && view.paths === null);
      root.hidden = empty;
      shown = empty ? null : view;
      if (view === null || empty) return;
      reading.textContent = view.reading ?? '';
      label.textContent = view.text;
      root.setAttribute('aria-label', `Global sea level over the years shown. ${view.text}`);
      const at = (view.year - view.first) / (view.last - view.first || 1);
      cursor.hidden = at < 0 || at > 1;
      cursor.style.left = `${String(at * 100)}%`;
      const key = `${String(view.first)}:${String(view.last)}:${view.paths?.key ?? ''}`;
      if (key === drawn) return;
      drawn = key;
      svg.replaceChildren(...stripParts(view));
      const { low, high } = seaLevelRange(view);
      zero.style.top = `${String((high / (high - low)) * 100)}%`;
    },
  };
}
