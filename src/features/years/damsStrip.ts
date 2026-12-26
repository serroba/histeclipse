/**
 * The room for water behind the world's dams along the years' slider (#2081), with Dams on: one
 * filled line from nothing, so its height is the room itself. Its caption says the room in the
 * year shown, and how much of the last year's that is. The file is the site's own, so the strip
 * shows even without the dams on the globe, which are Histeclipse Earth's. Dragged along, it
 * takes the years there, as the slider does.
 */

import { damsIn, shareOfLast, type DamsWorld } from '../../data/damsWorld';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { element } from '../../ui/dom';
import { dragYears } from './stripDrag';
import './damsStrip.css';

const NS = 'http://www.w3.org/2000/svg';

export interface DamsStripView {
  /** [year, km³] within the years shown, oldest first. */
  readonly points: readonly (readonly [year: number, room: number])[];
  /** The most room in any year, the top of the scale whichever years are shown. */
  readonly most: number;
  readonly first: number;
  readonly last: number;
  /** The year shown, marked. */
  readonly year: number;
  /** What the caption says of the year shown. */
  readonly text: string;
}

const many = (count: number): string => count.toLocaleString('en-GB');

/** What the caption says of `year`: past the record's last year, that year's. */
export function damsText(world: DamsWorld, year: number): string {
  const { first, last } = world;
  const at = Math.min(year, last);
  const now = damsIn(world, at);
  if (now === null) return `Room for water behind dams: added up here from ${String(first)}.`;
  const share = shareOfLast(world, at);
  return `Room for water behind dams, ${String(at)}: ${many(now.room)} km³${share === null ? '' : `, ${share} of ${String(last)}’s`}`;
}

/** What the strip shows of `world` for the years `first` to `last`, at `year`. */
export function damsView(
  world: DamsWorld,
  first: number,
  last: number,
  year: number,
): DamsStripView {
  return {
    points: world.room.flatMap((room, index) => {
      const at = world.first + index;
      return at < first || at > last ? [] : [[at, room] as const];
    }),
    most: Math.max(...world.room),
    first,
    last,
    year,
    text: damsText(world, year),
  };
}

/** What the strip shows for the view: with Dams on, on Earth's globe in the years; else nothing. */
export function damsShown(
  state: Pick<ViewState, 'layers' | 'mode' | 'ma' | 'time'>,
  record: Pick<LoadOnce<DamsWorld>, 'want' | 'value'>,
  shown: { readonly first: number; readonly last: number },
): DamsStripView | null {
  if (!state.layers.has('dams') || state.mode !== 'globe' || state.ma !== null) return null;
  record.want();
  const world = record.value();
  return world && damsView(world, shown.first, shown.last, state.time.date.year);
}

function shape(tag: string, name: string, points: string): SVGElement {
  const node = document.createElementNS(NS, tag);
  node.setAttribute('class', name);
  node.setAttribute('points', points);
  node.setAttribute('vector-effect', 'non-scaling-stroke');
  return node;
}

/** The room as a filled line in a 1000 × 100 box, its foot at nothing. */
function stripParts({ points, most, first, last }: DamsStripView): SVGElement[] {
  const span = last - first || 1;
  const x = (year: number): string => (((year - first) / span) * 1000).toFixed(1);
  const line = points
    .map(([year, room]) => `${x(year)},${(100 - (room / most) * 96).toFixed(1)}`)
    .join(' ');
  const [from, to] = [x(points[0]?.[0] ?? first), x(points.at(-1)?.[0] ?? last)];
  return [
    shape('polygon', 'dams-area', `${from},100 ${line} ${to},100`),
    shape('polyline', 'dams-line', line),
  ];
}

export interface DamsStrip {
  readonly root: HTMLElement;
  /** Draw it for the years shown; null hides it. */
  render(view: DamsStripView | null): void;
}

/** The strip; dragged along, `onYear` hears the year under the pointer. */
export function createDamsStrip(onYear: (year: number) => void, why?: HTMLElement): DamsStrip {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'dams-chart');
  svg.setAttribute('viewBox', '0 0 1000 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const cursor = element('span', { class: 'dams-cursor' });
  const plot = element('div', { class: 'dams-plot' }, svg, cursor);
  const label = element('span', { 'data-testid': 'dams-label' });
  const root = element(
    'div',
    { class: 'dams-strip', 'data-testid': 'dams-strip', role: 'img', hidden: '' },
    plot,
    element('span', { class: 'dams-caption' }, label, ...(why === undefined ? [] : [why])),
  );
  let shown: DamsStripView | null = null;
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
      const key = `${String(view.first)}:${String(view.last)}`;
      if (key === drawn) return;
      drawn = key;
      svg.replaceChildren(...stripParts(view));
    },
  };
}
