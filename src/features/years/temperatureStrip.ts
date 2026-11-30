/**
 * Global temperature along the years' slider, with the Temperature layer on: the chart the ice
 * ages show above deep time's slider, cut to the years shown. The global records it draws (Osman
 * et al. 2021, PAGES 2k, HadCRUT5), each in its colour, the 1850–1900 level dashed, the Holocene
 * corridor shaded where the years reach before industry, and the year shown marked. Scaled to the
 * years shown and the line's own range, so the industrial era's rise fills it. Dragged along, it
 * takes the years there, as the slider does. Its caption says the year's temperature, and which
 * record says it.
 */

import {
  completePoints,
  CORRIDOR_FROM,
  corridorOf,
  type HoloceneTemperature,
  type SeriesId,
} from '../../data/holoceneTemperature';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { astronomicalYear, formatYear } from '../../time/year';
import { element } from '../../ui/dom';
import './temperatureStrip.css';

const NS = 'http://www.w3.org/2000/svg';

/** The global records, newest first: the year's temperature is said from the first that has it. */
const GLOBAL: readonly { readonly id: SeriesId; readonly name: string }[] = [
  { id: 'hadcrut5', name: 'measured, HadCRUT5' },
  { id: 'pages2k', name: 'PAGES 2k' },
  { id: 'lgmr', name: 'Osman 2021' },
];

/** Where industry starts: the corridor is the band kept before it. */
const INDUSTRY = 1750;

type Line = readonly (readonly [year: number, celsius: number])[];

export interface TemperatureStripView {
  /** Each global record's [year, °C] within the years shown, oldest first. */
  readonly lines: readonly { readonly id: SeriesId; readonly points: Line }[];
  /** The years shown, astronomical. */
  readonly first: number;
  readonly last: number;
  /** The year shown, marked. */
  readonly year: number;
  /** The Holocene corridor, °C, where the years shown reach before industry; else null. */
  readonly corridor: { readonly low: number; readonly high: number } | null;
  /** What the caption says of the year shown. */
  readonly text: string;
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
): { readonly celsius: number; readonly year: number; readonly record: string } | null {
  for (const { id, name } of GLOBAL) {
    const series = data.series.find((each) => each.id === id);
    if (series === undefined) continue;
    const points = completePoints(series).map(([at, c]) => [at, c] as const);
    const latest = points.at(-1);
    // Past the latest complete year measured, that year's.
    if (id === 'hadcrut5' && latest !== undefined && year > latest[0]) {
      return { celsius: latest[1], year: latest[0], record: name };
    }
    const celsius = valueAt(points, year);
    if (celsius !== null) return { celsius, year, record: name };
  }
  return null;
}

/** What the caption says of `year`. */
export function temperatureText(data: HoloceneTemperature, year: number): string {
  const at = temperatureAt(data, year);
  if (at === null) return 'Global temperature: not recorded this far back.';
  const when = formatYear(astronomicalYear(Math.round(at.year)));
  return `Global temperature in ${when}: ${celsiusText(at.celsius)} against 1850–1900 (${at.record})`;
}

/** What the strip shows of `data` for the years `first` to `last`, at `year`. */
export function temperatureView(
  data: HoloceneTemperature,
  first: number,
  last: number,
  year: number,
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
    first,
    last,
    year,
    corridor: first < INDUSTRY && last > CORRIDOR_FROM ? corridorOf(data) : null,
    text: temperatureText(data, year),
  };
}

/**
 * What the strip shows for the view: with Temperature on, on Earth's globe in the years, the
 * records asked for and, once loaded, their view of the years shown; else nothing.
 */
export function temperatureShown(
  state: Pick<ViewState, 'layers' | 'mode' | 'ma' | 'time'>,
  records: Pick<LoadOnce<HoloceneTemperature>, 'want' | 'value'>,
  shown: { readonly first: number; readonly last: number },
): TemperatureStripView | null {
  if (!state.layers.has('temperature') || state.mode !== 'globe' || state.ma !== null) return null;
  records.want();
  const loaded = records.value();
  return loaded && temperatureView(loaded, shown.first, shown.last, state.time.date.year);
}

/** The strip's scale: its lowest and highest °C, with 0 (1850–1900) and the corridor in it. */
export function stripRange(view: TemperatureStripView): { low: number; high: number } {
  const values = view.lines.flatMap(({ points }) => points.map(([, c]) => c));
  const corridor = view.corridor === null ? [] : [view.corridor.low, view.corridor.high];
  const low = Math.min(0, ...values, ...corridor);
  const high = Math.max(0, ...values, ...corridor);
  const pad = Math.max(0.1, (high - low) * 0.08);
  return { low: low - pad, high: high + pad };
}

/** Where a year and a temperature fall in the strip's 1000 × 100 box. */
function scales(view: TemperatureStripView): {
  x: (year: number) => number;
  y: (celsius: number) => number;
} {
  const { low, high } = stripRange(view);
  const span = view.last - view.first || 1;
  return {
    x: (year) => ((year - view.first) / span) * 1000,
    y: (celsius) => 100 - ((celsius - low) / (high - low)) * 100,
  };
}

function svgNode(tag: string, attributes: Readonly<Record<string, string>>): SVGElement {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.setAttribute('vector-effect', 'non-scaling-stroke');
  return node;
}

/** The strip's lines, the 1850–1900 level and the corridor, in its 1000 × 100 box. */
function stripParts(view: TemperatureStripView): SVGElement[] {
  const { x, y } = scales(view);
  const parts: SVGElement[] = [];
  if (view.corridor !== null) {
    const left = Math.max(0, x(CORRIDOR_FROM));
    const right = Math.min(1000, x(INDUSTRY));
    parts.push(
      svgNode('rect', {
        class: 'temperature-corridor',
        x: left.toFixed(1),
        width: Math.max(0, right - left).toFixed(1),
        y: y(view.corridor.high).toFixed(1),
        height: (y(view.corridor.low) - y(view.corridor.high)).toFixed(1),
      }),
    );
  }
  parts.push(
    svgNode('line', {
      class: 'temperature-zero',
      x1: '0',
      x2: '1000',
      y1: y(0).toFixed(1),
      y2: y(0).toFixed(1),
    }),
  );
  for (const { id, points } of view.lines) {
    parts.push(
      svgNode('polyline', {
        class: `temperature-line is-${id}`,
        'data-series': id,
        points: points.map(([at, c]) => `${x(at).toFixed(1)},${y(c).toFixed(1)}`).join(' '),
      }),
    );
  }
  return parts;
}

export interface TemperatureStrip {
  readonly root: HTMLElement;
  /** Draw it for the years shown; null hides it. */
  render(view: TemperatureStripView | null): void;
}

/** The strip; dragged along, `onYear` hears the year under the pointer. */
export function createTemperatureStrip(
  onYear: (year: number) => void,
  why?: HTMLElement,
): TemperatureStrip {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'temperature-chart');
  svg.setAttribute('viewBox', '0 0 1000 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const cursor = element('span', { class: 'temperature-cursor' });
  const high = element('span', { class: 'temperature-tick is-high' });
  const zero = element('span', { class: 'temperature-tick is-zero' }, '1850–1900');
  const plot = element('div', { class: 'temperature-plot' }, svg, cursor, high, zero);
  const label = element('span', {
    class: 'temperature-label',
    'data-testid': 'temperature-label',
  });
  const root = element(
    'div',
    { class: 'temperature-strip', 'data-testid': 'temperature-strip', role: 'img', hidden: '' },
    plot,
    element('span', { class: 'temperature-caption' }, label, ...(why === undefined ? [] : [why])),
  );
  let shown: TemperatureStripView | null = null;
  let drawn = '';
  /** The year under the pointer, within the years shown. */
  const yearAt = (clientX: number): number | null => {
    const box = plot.getBoundingClientRect();
    if (shown === null || box.width === 0) return null;
    const share = Math.min(1, Math.max(0, (clientX - box.left) / box.width));
    return Math.round(shown.first + share * (shown.last - shown.first));
  };
  const move = (event: PointerEvent): void => {
    const year = yearAt(event.clientX);
    if (year !== null) onYear(year);
  };
  plot.addEventListener('pointerdown', (event) => {
    plot.setPointerCapture(event.pointerId);
    move(event);
  });
  plot.addEventListener('pointermove', (event) => {
    if (plot.hasPointerCapture(event.pointerId)) move(event);
  });
  return {
    root,
    render(view) {
      shown = view;
      root.hidden = view === null || view.lines.length === 0;
      if (view === null || root.hidden) return;
      label.textContent = view.text;
      root.setAttribute('aria-label', `Global temperature over the years shown. ${view.text}`);
      const at = (view.year - view.first) / (view.last - view.first || 1);
      cursor.hidden = at < 0 || at > 1;
      cursor.style.left = `${String(at * 100)}%`;
      const key = `${String(view.first)}:${String(view.last)}:${String(view.corridor !== null)}`;
      if (key === drawn) return;
      drawn = key;
      svg.replaceChildren(...stripParts(view));
      const { low, high: top } = stripRange(view);
      const share = (celsius: number): string =>
        `${String(((top - celsius) / (top - low)) * 100)}%`;
      const highest = Math.max(...view.lines.flatMap(({ points }) => points.map(([, c]) => c)));
      high.textContent = celsiusText(highest);
      high.style.top = share(highest);
      zero.style.top = share(0);
    },
  };
}
