/**
 * A yearly figure along the years' slider as one filled line from nothing, so its height is the
 * figure itself: the room for water behind dams, the fertiliser on the world's fields and the
 * fish landed from the sea (#2081). Its caption says the figure in the year shown. Dragged along, it takes the years
 * there, as the slider does.
 */

import { element } from '../../ui/dom';
import { dragYears } from './stripDrag';
import './areaStrip.css';

const NS = 'http://www.w3.org/2000/svg';

export interface AreaStripView {
  /** What is drawn, so another record over the same years is drawn anew. */
  readonly of: string;
  /** Each year's figure within the years shown, oldest first. */
  readonly points: readonly (readonly [year: number, figure: number])[];
  /** The most in any year, the top of the scale whichever years are shown. */
  readonly most: number;
  readonly first: number;
  readonly last: number;
  /** The year shown, marked. */
  readonly year: number;
  /** What the caption says of the year shown. */
  readonly text: string;
}

/** What the strip shows of `values`, a figure a year from `from`, for the years shown. */
export function areaView(
  record: { readonly of: string; readonly from: number; readonly values: readonly number[] },
  shown: { readonly first: number; readonly last: number },
  year: number,
  text: string,
): AreaStripView {
  return {
    of: record.of,
    points: record.values.flatMap((figure, index) => {
      const at = record.from + index;
      return at < shown.first || at > shown.last ? [] : [[at, figure] as const];
    }),
    most: Math.max(...record.values),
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

/** The figures as a filled line in a 1000 × 100 box, its foot at nothing. */
function stripParts({ points, most, first, last }: AreaStripView): SVGElement[] {
  const span = last - first || 1;
  const x = (year: number): string => (((year - first) / span) * 1000).toFixed(1);
  const line = points
    .map(([year, figure]) => `${x(year)},${(100 - (figure / most) * 96).toFixed(1)}`)
    .join(' ');
  const [from, to] = [x(points[0]?.[0] ?? first), x(points.at(-1)?.[0] ?? last)];
  return [
    shape('polygon', 'area-fill', `${from},100 ${line} ${to},100`),
    shape('polyline', 'area-line', line),
  ];
}

export interface AreaStrip {
  readonly root: HTMLElement;
  /** Draw it for the years shown; null hides it. */
  render(view: AreaStripView | null): void;
}

/** The strip of the layer named; dragged along, `onYear` hears the year under the pointer. */
export function createAreaStrip(
  name: 'dams' | 'fertiliser' | 'fishing',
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
  const root = element(
    'div',
    {
      class: `area-strip area-of-${name}`,
      'data-testid': `${name}-strip`,
      role: 'img',
      hidden: '',
    },
    plot,
    element('span', { class: 'area-caption' }, label, ...(why === undefined ? [] : [why])),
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
      label.textContent = view.text;
      root.setAttribute('aria-label', `The years shown. ${view.text}`);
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
