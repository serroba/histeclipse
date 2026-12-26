/**
 * A yearly figure along the years' slider as one filled line from nothing, so its height is the
 * figure itself: the room for water behind dams, the fertiliser on the world's fields, the fish
 * caught (#2081), the land built over (#2349) and how much more acid the sea is (#504). A second
 * figure can go beside it, as a line alone: the fish farmed (#2349). Its caption says the figures
 * in the year shown. Dragged along, it takes the years there, as the slider does.
 */

import { element } from '../../ui/dom';
import { dragYears } from './stripDrag';
import './areaStrip.css';

const NS = 'http://www.w3.org/2000/svg';

type Figures = readonly (readonly [year: number, figure: number])[];

export interface AreaStripView {
  /** What is drawn, so another record over the same years is drawn anew. */
  readonly of: string;
  /** Each year's figure within the years shown, oldest first. */
  readonly points: Figures;
  /** A second figure on the same scale, and what the caption says of it. */
  readonly beside: { readonly points: Figures; readonly text: string } | null;
  /** The most in any year, the top of the scale whichever years are shown. */
  readonly most: number;
  readonly first: number;
  readonly last: number;
  /** The year shown, marked. */
  readonly year: number;
  /** What the caption says of the year shown. */
  readonly text: string;
}

export interface AreaRecord {
  readonly of: string;
  /** The year of the first figure; one a year from there, or one in every `each` years. */
  readonly from: number;
  readonly each?: number;
  readonly values: readonly number[];
  /** A second figure over the same years, and what to say of it in the year shown. */
  readonly beside?: { readonly values: readonly number[]; readonly text: string };
}

/** What the strip shows of the record for the years shown. */
export function areaView(
  record: AreaRecord,
  shown: { readonly first: number; readonly last: number },
  year: number,
  text: string,
): AreaStripView {
  const { of, from, each = 1, values, beside } = record;
  const within = (figures: readonly number[]): Figures =>
    figures.flatMap((figure, index) => {
      const at = from + index * each;
      return at < shown.first || at > shown.last ? [] : [[at, figure] as const];
    });
  return {
    of,
    points: within(values),
    beside: beside === undefined ? null : { points: within(beside.values), text: beside.text },
    most: Math.max(...values, ...(beside?.values ?? [])),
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

/** The figures as a filled line in a 1000 × 100 box, its foot at nothing; a second as a line. */
function stripParts({ points, beside, most, first, last }: AreaStripView): SVGElement[] {
  const span = last - first || 1;
  const x = (year: number): string => (((year - first) / span) * 1000).toFixed(1);
  const through = (figures: Figures): string =>
    figures
      .map(([year, figure]) => `${x(year)},${(100 - (figure / most) * 96).toFixed(1)}`)
      .join(' ');
  const line = through(points);
  const [from, to] = [x(points[0]?.[0] ?? first), x(points.at(-1)?.[0] ?? last)];
  return [
    shape('polygon', 'area-fill', `${from},100 ${line} ${to},100`),
    shape('polyline', 'area-line', line),
    ...(beside === null ? [] : [shape('polyline', 'area-beside', through(beside.points))]),
  ];
}

export interface AreaStrip {
  readonly root: HTMLElement;
  /** Draw it for the years shown; null hides it. */
  render(view: AreaStripView | null): void;
}

/** The strip of the layer named; dragged along, `onYear` hears the year under the pointer. */
export function createAreaStrip(
  name: 'dams' | 'fertiliser' | 'fishing' | 'built-up' | 'acidity',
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
