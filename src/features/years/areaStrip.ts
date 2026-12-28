/**
 * A yearly figure along the years' slider as one filled line from nothing, so its height is the
 * figure itself: the room for water behind dams, the fertiliser on the world's fields, the fish
 * caught (#2081), the land built over (#2349) and how much more acid the sea is (#504). A second
 * figure can go beside it, as a line alone: the fish farmed (#2349). A record that goes below
 * nothing is filled down to it, and one with years missing has a gap there: the water on land
 * (#506). A limit for either is a dashed line across: the haze's (#507). Its caption says the
 * figures in the year shown. Dragged along, it takes the years there, as the slider does.
 */

import { element } from '../../ui/dom';
import { dragYears } from './stripDrag';
import './areaStrip.css';

const NS = 'http://www.w3.org/2000/svg';

type Figures = readonly (readonly [year: number, figure: number])[];

/** The limit of the figure filled, and of the one beside it. */
interface Limits {
  readonly own: number;
  readonly beside: number;
}

export interface AreaStripView {
  /** What is drawn, so another record over the same years is drawn anew. */
  readonly of: string;
  /** Each year's figure within the years shown, oldest first. */
  readonly points: Figures;
  /** A second figure on the same scale, and what the caption says of it. */
  readonly beside: { readonly points: Figures; readonly text: string } | null;
  /** Limits on the same scale, each drawn in the colour of the figure it is for. */
  readonly limits: Limits | null;
  /** The most in any year, the top of the scale whichever years are shown. */
  readonly most: number;
  /** The least in any year, where that is below nothing; else nothing, the strip's foot. */
  readonly least: number;
  /** The years from one figure to the next: a longer step is a gap. */
  readonly each: number;
  readonly first: number;
  readonly last: number;
  /** The year shown, marked. */
  readonly year: number;
  /** What the caption says of the year shown. */
  readonly text: string;
}

export interface AreaRecord {
  readonly of: string;
  /**
   * The year of the first figure; one a year from there, or one in every `each` years. Or the
   * year of each, where they are not evenly apart: the line then runs on between them (#503).
   */
  readonly from: number | readonly number[];
  readonly each?: number;
  /** Null where a year has no figure. */
  readonly values: readonly (number | null)[];
  /** A second figure over the same years, and what to say of it in the year shown. */
  readonly beside?: { readonly values: readonly number[]; readonly text: string };
  /** A limit for each of the two. */
  readonly limits?: Limits;
}

/** What the strip shows of the record for the years shown. */
export function areaView(
  record: AreaRecord,
  shown: { readonly first: number; readonly last: number },
  year: number,
  text: string,
): AreaStripView {
  const { of, from, each = 1, values, beside, limits = null } = record;
  const listed = typeof from === 'number' ? null : from;
  const yearOf = (index: number): number =>
    typeof from === 'number' ? from + index * each : (from[index] ?? Infinity);
  const isShown = (index: number): boolean =>
    listed === null
      ? yearOf(index) >= shown.first && yearOf(index) <= shown.last
      : // Of years listed, the one either side too: the line runs out of the box towards it.
        yearOf(index + 1) > shown.first && (index === 0 || yearOf(index - 1) < shown.last);
  const within = (figures: readonly (number | null)[]): Figures =>
    figures.flatMap((figure, index) =>
      figure === null || !isShown(index) ? [] : [[yearOf(index), figure] as const],
    );
  const known = values.filter((figure) => figure !== null);
  return {
    of,
    points: within(values),
    beside: beside === undefined ? null : { points: within(beside.values), text: beside.text },
    limits,
    most: Math.max(...known, ...(beside?.values ?? []), limits?.own ?? 0, limits?.beside ?? 0),
    least: Math.min(0, ...known),
    each: listed === null ? each : Infinity,
    first: shown.first,
    last: shown.last,
    year,
    text,
  };
}

function shape(tag: string, name: string, points: string): SVGElement {
  const node = document.createElementNS(NS, tag);
  node.setAttribute('class', name);
  node.setAttribute('points', points);
  node.setAttribute('vector-effect', 'non-scaling-stroke');
  return node;
}

/** The figures in runs with no year missing. */
function runsOf(points: Figures, each: number): Figures[] {
  const runs: (readonly [number, number])[][] = [];
  for (const point of points) {
    const run = runs.at(-1);
    const before = run?.at(-1);
    if (run === undefined || before === undefined || point[0] - before[0] > each)
      runs.push([point]);
    else run.push(point);
  }
  return runs;
}

/** The figures as filled lines in a 1000 × 100 box, down or up to nothing; a second as a line. */
function stripParts(view: AreaStripView): SVGElement[] {
  const { points, beside, limits, most, least, each, first, last } = view;
  const span = last - first || 1;
  // Room under the least, as over the most, so that its line is not cut in half.
  const foot = least < 0 ? 96 : 100;
  const x = (year: number): string => (((year - first) / span) * 1000).toFixed(1);
  const height = (figure: number): number =>
    foot - ((figure - least) / (most - least)) * (foot - 4);
  const nothing = String(Number(height(0).toFixed(1)));
  const through = (figures: Figures): string =>
    figures.map(([year, figure]) => `${x(year)},${height(figure).toFixed(1)}`).join(' ');
  const across = (name: string, limit: number): SVGElement => {
    const level = height(limit).toFixed(1);
    return shape('polyline', name, `0,${level} 1000,${level}`);
  };
  const drawn = runsOf(points, each).flatMap((run) => {
    const line = through(run);
    const [from, to] = [x(run[0]?.[0] ?? first), x(run.at(-1)?.[0] ?? last)];
    return [
      shape('polygon', 'area-fill', `${from},${nothing} ${line} ${to},${nothing}`),
      shape('polyline', 'area-line', line),
    ];
  });
  return [
    ...(least < 0 ? [shape('polyline', 'area-zero', `0,${nothing} 1000,${nothing}`)] : []),
    ...drawn,
    ...(beside === null ? [] : [shape('polyline', 'area-beside', through(beside.points))]),
    ...(limits === null
      ? []
      : [across('area-limit', limits.own), across('area-limit is-beside', limits.beside)]),
  ];
}

export interface AreaStrip {
  readonly root: HTMLElement;
  /** Draw it for the years shown; null hides it. */
  render(view: AreaStripView | null): void;
}

/** The strip of the layer named; dragged along, `onYear` hears the year under the pointer. */
export function createAreaStrip(
  name:
    'dams' | 'fertiliser' | 'fishing' | 'built-up' | 'acidity' | 'land-water' | 'haze' | 'farmland',
  onYear: (year: number) => void,
  why?: HTMLElement,
): AreaStrip {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'area-chart');
  svg.setAttribute('viewBox', '0 0 1000 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const cursor = element('span', { class: 'area-cursor' });
  const plot = element('div', { class: 'area-plot' }, svg, cursor);
  const label = element('span', { 'data-testid': `${name}-label` });
  const besideLabel = element('span', { 'data-testid': `${name}-beside` });
  // Marks as the two are drawn, one filled and one a line, so that colour alone doesn't tell them.
  const [mark, besideMark] = [
    element('span', { class: 'area-mark', 'aria-hidden': 'true' }),
    element('span', { class: 'area-mark is-beside', 'aria-hidden': 'true' }),
  ];
  const first = element('span', { class: 'area-said' }, mark, label);
  const second = element('span', { class: 'area-said' }, besideMark, besideLabel);
  const root = element(
    'div',
    {
      class: `area-strip area-of-${name}`,
      'data-testid': `${name}-strip`,
      role: 'img',
      hidden: '',
    },
    plot,
    element('span', { class: 'area-caption' }, first, second, ...(why === undefined ? [] : [why])),
  );
  let shown: AreaStripView | null = null;
  let drawn = '';
  dragYears(plot, () => shown, onYear);
  return {
    root,
    render(view) {
      const empty = view === null || view.points.length < 2;
      root.hidden = empty;
      shown = empty ? null : view;
      if (view === null || empty) return;
      const { text, beside } = view;
      label.textContent = text;
      besideLabel.textContent = beside?.text ?? '';
      mark.hidden = second.hidden = beside === null;
      root.setAttribute(
        'aria-label',
        `The years shown. ${text}${beside === null ? '' : `; ${beside.text}`}`,
      );
      const at = (view.year - view.first) / (view.last - view.first || 1);
      cursor.hidden = at < 0 || at > 1;
      cursor.style.left = `${String(at * 100)}%`;
      const key = [view.of, view.first, view.last].join(':');
      if (key === drawn) return;
      drawn = key;
      svg.replaceChildren(...stripParts(view));
    },
  };
}
