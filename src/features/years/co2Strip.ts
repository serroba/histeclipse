/**
 * Carbon dioxide in the air along the years' slider (#1445), with the Air layer on: one line, the
 * Antarctic ice cores before 1959 and Mauna Loa's measurements from then, a mark where they join,
 * and a dashed line at the 1750 level. Its caption says the level in the year shown. Past today
 * it carries on as the emissions paths' concentrations (#2180), and the caption names the path.
 * Dragged along, it takes the years there, as the slider does.
 */

import { co2InYear, co2Series, co2Text, type Atmosphere } from '../../data/atmosphere';
import { pathway, type Pathways } from '../../data/emissions';
import { pathColour } from '../../data/warmingTypes';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { isAhead } from '../../time/present';
import { astronomicalYear, formatYear } from '../../time/year';
import { curveDetail, projectedValue } from '../../ui/curveDetail';
import { element } from '../../ui/dom';
import { elementAt } from '../../util/arrays';
import { dragYears } from './stripDrag';
import {
  co2Paths,
  pathName,
  pathPoints,
  pathRow,
  PATHS_FROM,
  pathsSaid,
  type PathLine,
  type PathsPicked,
  type StripPaths,
} from '../../ui/stripPaths';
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
  /** The year shown, marked. */
  readonly year: number;
  /** The emissions paths' CO₂, where the years shown reach them and they have loaded. */
  readonly paths: StripPaths | null;
  /** What the caption says of the year shown. */
  readonly text: string;
  readonly reading?: string;
}

/** The paths' CO₂, and which the reader follows and compares. */
export interface Co2Ahead {
  readonly pathways: Pathways;
  readonly picks: PathsPicked;
}

/**
 * The line's points in the strip's 1000 × 100 box, higher up for more CO₂, scaled to the years
 * shown and to the range of the line and of every path, so the scale stays put whichever path is
 * picked; the 1750 level's height, null outside that range; and each path's line.
 */
export function co2StripPoints(view: Co2StripView): {
  readonly points: readonly (readonly [number, number])[];
  readonly level: number | null;
  readonly paths: readonly (PathLine & { readonly drawn: string })[];
} {
  const values = view.series.map(([, ppm]) => ppm);
  const reached = view.paths === null ? [] : [view.paths.low, view.paths.high];
  const low = Math.min(...values, ...reached);
  const high = Math.max(...values, ...reached);
  const range = high - low || 1;
  const span = view.last - view.first || 1;
  const x = (year: number): number => ((year - view.first) / span) * 1000;
  const y = (ppm: number): number => 100 - ((ppm - low) / range) * 100;
  return {
    points: view.series.map(([year, ppm]) => [x(year), y(ppm)]),
    level: view.preindustrial >= low && view.preindustrial <= high ? y(view.preindustrial) : null,
    paths: view.paths === null ? [] : pathPoints(view.paths, { x, y }).lines,
  };
}

/**
 * What the caption says of a `year` past today: each path spoken of with its CO₂, named and said
 * to be projected. Null where the paths give nothing.
 */
export function co2PathText(
  { pathways, picks }: Co2Ahead,
  year: number,
  preindustrial: number,
): string | null {
  const said = pathsSaid(picks).flatMap((id) => {
    const [at, ppm] = pathRow(pathway(pathways, id).co2, year) ?? [];
    if (at === undefined || ppm === undefined) return [];
    const share = `${String(Math.round((ppm / preindustrial) * 100))}%`;
    return [{ at, text: `${pathName(id)}: ${String(Math.round(ppm))} ppm, ${share}` }];
  });
  const [first] = said;
  if (first === undefined) return null;
  const when = formatYear(astronomicalYear(first.at));
  const paths = said.map(({ text }, index) => (index === 0 ? `${text} of 1750` : text)).join(' · ');
  return `CO₂ in ${when}, ${paths} · projected`;
}

/**
 * What the strip shows of `atmosphere` for the years `first` to `last`, at `year`; with the
 * paths' CO₂, how it carries on past today.
 */
export function co2View(
  atmosphere: Atmosphere,
  first: number,
  last: number,
  year: number,
  ahead: Co2Ahead | null = null,
): Co2StripView {
  const preindustrial = atmosphere.gases.find(({ id }) => id === 'co2')?.preindustrial ?? 278;
  const sample = co2InYear(atmosphere, year);
  const ppm = (n: number) => String(Math.round(n)) + ' ppm';
  const paths = ahead && co2Paths(ahead.pathways, first, last, ahead.picks);
  return {
    reading:
      projectedValue(paths, year, ppm) ||
      (sample?.year === year ? ppm(sample.value) : 'No reading'),
    series: co2Series(atmosphere, first, last),
    first,
    last,
    preindustrial,
    measuredFrom: elementAt(atmosphere.co2Measured.points, 0)[0],
    year,
    paths,
    text:
      (ahead !== null && isAhead(year) ? co2PathText(ahead, year, preindustrial) : null) ??
      co2Text(atmosphere, year),
  };
}

/**
 * What the strip shows for the view: with the Air layer on, on the globe and in the years,
 * the record asked for and, once loaded, its view of the years shown; else nothing. The paths
 * are asked for where the years shown reach them, and join once they have loaded.
 */
export function co2Shown(
  state: Pick<ViewState, 'layers' | 'mode' | 'ma' | 'time' | 'climate'>,
  atmosphere: Pick<LoadOnce<Atmosphere>, 'want' | 'value'>,
  shown: { readonly first: number; readonly last: number },
  paths: Pick<LoadOnce<Pathways>, 'want' | 'value'>,
): Co2StripView | null {
  if (!state.layers.has('air') || state.mode !== 'globe' || state.ma !== null) return null;
  atmosphere.want();
  if (shown.last > PATHS_FROM) paths.want();
  const loaded = atmosphere.value();
  const pathways = shown.last > PATHS_FROM ? paths.value() : null;
  const { scenario: picked, compare } = state.climate;
  return (
    loaded &&
    co2View(
      loaded,
      shown.first,
      shown.last,
      state.time.date.year,
      pathways && { pathways, picks: { picked, compare } },
    )
  );
}

export interface Co2Strip {
  readonly root: HTMLElement;
  /** Draw it for the years shown; null hides it. */
  render(view: Co2StripView | null): void;
}

/** The strip; dragged along, `onYear` hears the year under the pointer. */
export function createCo2Strip(onYear: (year: number) => void, why?: HTMLElement): Co2Strip {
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
  const cursor = element('span', { class: 'co2-cursor' });
  const label = element('span', { class: 'co2-label', 'data-testid': 'co2-label' });
  const plot = element('div', { class: 'co2-plot' }, svg, join, cursor);
  const root = element(
    'div',
    { class: 'co2-strip', 'data-testid': 'co2-strip', role: 'group', hidden: '' },
    plot,
    element('span', { class: 'co2-caption' }, label, ...(why === undefined ? [] : [why])),
  );
  let shown: Co2StripView | null = null;
  const reading = curveDetail(root, 'CO₂');
  let drawn = '';
  dragYears(plot, () => shown, onYear);
  return {
    root,
    render(view) {
      root.hidden = view === null || (view.series.length < 2 && view.paths === null);
      shown = root.hidden ? null : view;
      if (view === null || root.hidden) return;
      const now = (view.year - view.first) / (view.last - view.first || 1);
      cursor.hidden = now < 0 || now > 1;
      cursor.style.left = `${String(now * 100)}%`;
      // Taller with the paths, which reach far above the record: it keeps its shape under them.
      plot.classList.toggle('has-paths', view.paths !== null);
      reading.textContent = view.reading ?? '';
      label.textContent = view.text;
      root.setAttribute(
        'aria-label',
        `Carbon dioxide in the air over the years shown. ${view.text}`,
      );
      const key = `${String(view.first)}:${String(view.last)}:${String(view.series.length)}:${view.paths?.key ?? ''}`;
      if (key === drawn) return;
      drawn = key;
      const { points, level, paths } = co2StripPoints(view);
      const line = document.createElementNS(NS, 'polyline');
      line.setAttribute('class', 'co2-record');
      line.setAttribute(
        'points',
        points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '),
      );
      line.setAttribute('vector-effect', 'non-scaling-stroke');
      // The paths go under the record, so the years measured since 2015 are drawn over them.
      const parts: SVGElement[] = [
        ...paths.map(({ id, role, drawn: path }) => {
          const ahead = document.createElementNS(NS, 'polyline');
          ahead.setAttribute('class', `co2-path is-${role}`);
          ahead.setAttribute('data-path', id);
          ahead.setAttribute('points', path);
          ahead.setAttribute('stroke', pathColour(id));
          ahead.setAttribute('vector-effect', 'non-scaling-stroke');
          return ahead;
        }),
        line,
      ];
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
