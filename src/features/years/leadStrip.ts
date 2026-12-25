/**
 * Lead in Greenland's ice along the years' slider (#2079), with Ancient mining on: two ice cores
 * side by side, each in its colour, against the lead that dust alone brings. The scale is in
 * tenfold steps, or the 1900s would flatten Rome to nothing. A shaded band is as far as natural
 * ice strays by itself. The caption says the lead in the year shown, which core says it, and what
 * was happening. Dragged along, it takes the years there, as the slider does.
 */

import { leadAt, type IceLead, type LeadCore } from '../../data/iceLead';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { astronomicalYear, formatYear, toHistoricalYear } from '../../time/year';
import { element } from '../../ui/dom';
import { LEAD_MOMENTS, LEAD_NAMES } from './leadMoments';
import { dragYears } from './stripDrag';
import './leadStrip.css';

const NS = 'http://www.w3.org/2000/svg';

/** A name is drawn where its years take this share of the strip for each of its letters. */
const LETTER = 0.014;

export interface LeadStripView {
  /** Each core's steps within the years shown, one either side, drawn at each step's middle. */
  readonly lines: readonly {
    readonly id: LeadCore['id'];
    readonly natural: LeadCore['natural'];
    readonly points: readonly (readonly [year: number, times: number])[];
  }[];
  readonly first: number;
  readonly last: number;
  /** The year shown, marked. */
  readonly year: number;
  /** What the caption says of the year shown. */
  readonly text: string;
  /** The core it says it from, for its colour beside it; null where neither has the year. */
  readonly from: LeadCore['id'] | null;
}

/** `times` as the caption says it: to a tenth below ten, whole from there. */
export function timesText(times: number): string {
  return `${times < 9.95 ? times.toFixed(1) : String(Math.round(times))} times natural`;
}

/** A step's years, the era said once: `200–176 BCE`. A step never crosses from one to the other. */
function yearsText(first: number, last: number): string {
  const { year } = toHistoricalYear(astronomicalYear(first));
  return `${String(year)}–${formatYear(astronomicalYear(last))}`;
}

/** The year the caption speaks of for `year`: past the last ice, that ice's. */
function yearSaid(cores: readonly LeadCore[], year: number): number {
  return Math.min(year, Math.max(...cores.map(({ points }) => points.at(-1)?.[1] ?? year)));
}

/** What the caption says of `year`. */
export function leadText(cores: readonly LeadCore[], year: number): string {
  const at = yearSaid(cores, year);
  const found = leadAt(cores, at);
  if (found === null) {
    return 'Lead in Greenland’s ice: this record starts in 1100 BCE.';
  }
  const { core, step } = found;
  const [first, last, times] = step;
  const [low, high] = core.natural;
  const range = times >= low && times <= high ? ', no more than ice varies by itself' : '';
  const moment = LEAD_MOMENTS.find((each) => at >= each.first && at <= each.last);
  const says = moment === undefined ? '' : ` · ${moment.says}`;
  return `Lead in Greenland’s ice, ${yearsText(first, last)}: ${timesText(times)}${range} (${core.name} core)${says}`;
}

/** What the strip shows of `cores` for the years `first` to `last`, at `year`. */
export function leadView(
  cores: readonly LeadCore[],
  first: number,
  last: number,
  year: number,
): LeadStripView {
  const lines = cores.flatMap(({ id, natural, points }) => {
    const middles = points.map(([from, to, times]) => [(from + to) / 2, times] as const);
    const inside = middles.findIndex(([at]) => at >= first);
    if (inside < 0) return [];
    const after = middles.findIndex(([at]) => at > last);
    const kept = middles.slice(Math.max(0, inside - 1), after < 0 ? middles.length : after + 1);
    return kept.length < 2 ? [] : [{ id, natural, points: kept }];
  });
  const from = leadAt(cores, yearSaid(cores, year))?.core.id ?? null;
  return { lines, first, last, year, text: leadText(cores, year), from };
}

/**
 * What the strip shows for the view: with Ancient mining on, on Earth's globe in the years, the
 * record asked for and, once loaded, its view of the years shown; else nothing.
 */
export function leadShown(
  state: Pick<ViewState, 'layers' | 'mode' | 'ma' | 'time'>,
  record: Pick<LoadOnce<IceLead>, 'want' | 'value'>,
  shown: { readonly first: number; readonly last: number },
): LeadStripView | null {
  if (!state.layers.has('ancientMining') || state.mode !== 'globe' || state.ma !== null) {
    return null;
  }
  record.want();
  const loaded = record.value();
  return loaded && leadView(loaded.cores, shown.first, shown.last, state.time.date.year);
}

/** The strip's scale, in tenfold steps: every step shown, and the natural level, in it. */
export function leadRange(view: LeadStripView): { readonly low: number; readonly high: number } {
  const values = view.lines.flatMap(({ natural, points }) => [
    ...natural,
    ...points.map(([, times]) => times),
  ]);
  const logs = [0, ...values.map((times) => Math.log10(times))];
  const pad = (Math.max(...logs) - Math.min(...logs)) * 0.06;
  return { low: Math.min(...logs) - pad, high: Math.max(...logs) + pad };
}

function svgNode(tag: string, attributes: Readonly<Record<string, string>>): SVGElement {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.setAttribute('vector-effect', 'non-scaling-stroke');
  return node;
}

/** The natural bands, the natural level, ten times it, then the cores, in a 1000 × 100 box. */
function stripParts(view: LeadStripView): SVGElement[] {
  const { low, high } = leadRange(view);
  const span = view.last - view.first || 1;
  const x = (year: number): string => (((year - view.first) / span) * 1000).toFixed(1);
  const y = (times: number): string =>
    (100 - ((Math.log10(times) - low) / (high - low)) * 100).toFixed(1);
  const level = (times: number): SVGElement =>
    svgNode('line', {
      class: 'lead-level',
      x1: '0',
      x2: '1000',
      y1: y(times),
      y2: y(times),
    });
  const bands = view.lines.map(({ id, natural: [least, most], points }) => {
    const [from, to] = [x(points[0]?.[0] ?? view.first), x(points.at(-1)?.[0] ?? view.last)];
    return svgNode('polygon', {
      class: `lead-natural is-${id}`,
      points: `${from},${y(most)} ${to},${y(most)} ${to},${y(least)} ${from},${y(least)}`,
    });
  });
  const lines = view.lines.toReversed().map(({ id, points }) =>
    svgNode('polyline', {
      class: `lead-line is-${id}`,
      'data-series': id,
      points: points.map(([year, times]) => `${x(year)},${y(times)}`).join(' '),
    }),
  );
  return [...bands, level(1), ...(high > 1 ? [level(10)] : []), ...lines];
}

/** The names with room for them, each over the middle of its years. */
function stripNames(view: LeadStripView): HTMLElement[] {
  const span = view.last - view.first || 1;
  return LEAD_NAMES.flatMap(({ first, last, name }) => {
    const [from, to] = [Math.max(first, view.first), Math.min(last, view.last)];
    if ((to - from) / span < name.length * LETTER) return [];
    const label = element('span', { class: 'lead-name' }, name);
    // Set as a property: the site's Content-Security-Policy refuses a style attribute.
    label.style.left = `${String((((from + to) / 2 - view.first) / span) * 100)}%`;
    return [label];
  });
}

export interface LeadStrip {
  readonly root: HTMLElement;
  /** Draw it for the years shown; null hides it. */
  render(view: LeadStripView | null): void;
}

/** The strip; dragged along, `onYear` hears the year under the pointer. */
export function createLeadStrip(onYear: (year: number) => void, why?: HTMLElement): LeadStrip {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'lead-chart');
  svg.setAttribute('viewBox', '0 0 1000 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const cursor = element('span', { class: 'lead-cursor' });
  const natural = element('span', { class: 'lead-tick' }, 'natural');
  const tenfold = element('span', { class: 'lead-tick' }, '10 times');
  const names = element('div', { class: 'lead-names' });
  const plot = element('div', { class: 'lead-plot' }, svg, names, cursor, natural, tenfold);
  const swatch = element('span', { class: 'lead-swatch' });
  const label = element('span', { 'data-testid': 'lead-label' });
  const root = element(
    'div',
    { class: 'lead-strip', 'data-testid': 'lead-strip', role: 'img', hidden: '' },
    plot,
    element('span', { class: 'lead-caption' }, swatch, label, ...(why === undefined ? [] : [why])),
  );
  let shown: LeadStripView | null = null;
  let drawn = '';
  dragYears(plot, () => shown, onYear);
  return {
    root,
    render(view) {
      const empty = view === null || view.lines.length === 0;
      root.hidden = empty;
      shown = empty ? null : view;
      if (view === null || empty) return;
      label.textContent = view.text;
      swatch.className = `lead-swatch is-${view.from ?? 'none'}`;
      root.setAttribute('aria-label', `Lead in Greenland’s ice over the years shown. ${view.text}`);
      const at = (view.year - view.first) / (view.last - view.first || 1);
      cursor.hidden = at < 0 || at > 1;
      cursor.style.left = `${String(at * 100)}%`;
      const key = `${String(view.first)}:${String(view.last)}`;
      if (key === drawn) return;
      drawn = key;
      svg.replaceChildren(...stripParts(view));
      names.replaceChildren(...stripNames(view));
      const { low, high } = leadRange(view);
      const top = (log: number): string => `${String(((high - log) / (high - low)) * 100)}%`;
      natural.style.top = top(0);
      tenfold.hidden = high <= 1;
      tenfold.style.top = top(1);
    },
  };
}
