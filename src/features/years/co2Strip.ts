/**
 * Carbon dioxide in the air along the years' slider (#1445), with the Air layer on: one line, the
 * Antarctic ice cores before 1959 and Mauna Loa's measurements from then, a mark where they join,
 * and a dashed line at the 1750 level. Its caption says the level in the year shown.
 */

import { co2Series, co2Text, type Atmosphere } from '../../data/atmosphere';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { element } from '../../ui/dom';
import { elementAt } from '../../util/arrays';
import './co2Strip.css';

const NS = 'http://www.w3.org/2000/svg';

export interface Co2StripView {
  /** [year, ppm], oldest first: the ice cores', then the measured years. */
  readonly series: readonly (readonly [number, number])[];
  /** The years shown, astronomical. */
  readonly first: number;
  readonly last: number;
  /** The level in 1750, ppm, drawn dashed where it is in the line's range. */
  readonly preindustrial: number;
  /** The first measured year, marked where the records join. */
  readonly measuredFrom: number;
  /** What the caption says of the year shown. */
  readonly text: string;
}

/**
 * The line's points in the strip's 1000 × 100 box, higher up for more CO₂, scaled to the years
 * shown and to the line's own range; and the 1750 level's height, null outside that range.
 */
export function co2StripPoints(view: Co2StripView): {
  readonly points: readonly (readonly [number, number])[];
  readonly level: number | null;
} {
  const values = view.series.map(([, ppm]) => ppm);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const range = high - low || 1;
  const span = view.last - view.first || 1;
  const y = (ppm: number): number => 100 - ((ppm - low) / range) * 100;
  return {
    points: view.series.map(([year, ppm]) => [((year - view.first) / span) * 1000, y(ppm)]),
    level: view.preindustrial >= low && view.preindustrial <= high ? y(view.preindustrial) : null,
  };
}

/** What the strip shows of `atmosphere` for the years `first` to `last`, at `year`. */
export function co2View(
  atmosphere: Atmosphere,
  first: number,
  last: number,
  year: number,
): Co2StripView {
  return {
    series: co2Series(atmosphere, first, last),
    first,
    last,
    preindustrial: atmosphere.gases.find(({ id }) => id === 'co2')?.preindustrial ?? 278,
    measuredFrom: elementAt(atmosphere.co2Measured.points, 0)[0],
    text: co2Text(atmosphere, year),
  };
}

/**
 * What the strip shows for the view: with the Air layer on, on the globe and in the years,
 * the record asked for and, once loaded, its view of the years shown; else nothing.
 */
export function co2Shown(
  state: Pick<ViewState, 'layers' | 'mode' | 'ma' | 'time'>,
  atmosphere: Pick<LoadOnce<Atmosphere>, 'want' | 'value'>,
  shown: { readonly first: number; readonly last: number },
): Co2StripView | null {
  if (!state.layers.has('air') || state.mode !== 'globe' || state.ma !== null) return null;
  atmosphere.want();
  const loaded = atmosphere.value();
  return loaded && co2View(loaded, shown.first, shown.last, state.time.date.year);
}

export interface Co2Strip {
  readonly root: HTMLElement;
  /** Draw it for the years shown; null hides it. */
  render(view: Co2StripView | null): void;
}

export function createCo2Strip(why?: HTMLElement): Co2Strip {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'co2-line');
  svg.setAttribute('viewBox', '0 0 1000 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const join = element('span', {
    class: 'co2-join',
    title: 'From 1959 measured in the air at Mauna Loa; before, the Antarctic ice cores',
    hidden: '',
  });
  const label = element('span', { class: 'co2-label', 'data-testid': 'co2-label' });
  const root = element(
    'div',
    { class: 'co2-strip', 'data-testid': 'co2-strip', role: 'img', hidden: '' },
    element('div', { class: 'co2-plot' }, svg, join),
    element('span', { class: 'co2-caption' }, label, ...(why === undefined ? [] : [why])),
  );
  let drawn = '';
  return {
    root,
    render(view) {
      root.hidden = view === null || view.series.length < 2;
      if (view === null || root.hidden) return;
      label.textContent = view.text;
      root.setAttribute(
        'aria-label',
        `Carbon dioxide in the air over the years shown. ${view.text}`,
      );
      const key = `${String(view.first)}:${String(view.last)}:${String(view.series.length)}`;
      if (key === drawn) return;
      drawn = key;
      const { points, level } = co2StripPoints(view);
      const line = document.createElementNS(NS, 'polyline');
      line.setAttribute(
        'points',
        points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '),
      );
      line.setAttribute('vector-effect', 'non-scaling-stroke');
      const parts: SVGElement[] = [line];
      if (level !== null) {
        const dashed = document.createElementNS(NS, 'line');
        dashed.setAttribute('class', 'co2-level');
        dashed.setAttribute('x1', '0');
        dashed.setAttribute('x2', '1000');
        dashed.setAttribute('y1', level.toFixed(1));
        dashed.setAttribute('y2', level.toFixed(1));
        dashed.setAttribute('vector-effect', 'non-scaling-stroke');
        parts.unshift(dashed);
      }
      svg.replaceChildren(...parts);
      const at = (view.measuredFrom - view.first) / (view.last - view.first || 1);
      join.hidden = at <= 0 || at >= 1;
      join.style.left = `${String(at * 100)}%`;
    },
  };
}
