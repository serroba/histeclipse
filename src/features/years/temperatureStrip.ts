/**
 * Global temperature along the years' slider, with the Temperature layer on: the chart the ice
 * ages show above deep time's slider, cut to the years shown. The global records it draws (Osman
 * et al. 2021, PAGES 2k, HadCRUT5), each in its colour, the 1850–1900 level dashed, the Holocene
 * corridor shaded where the years reach before industry, and the year shown marked. Scaled to the
 * years shown and the line's own range, so the industrial era's rise fills it. Dragged along, it
 * takes the years there, as the slider does. Its caption says the year's temperature, and which
 * record says it. Past today it carries on as the emissions paths (#2180), each a 20-year mean:
 * the picked one with its very likely range shaded, and the caption names the path. Each record
 * has its own 95% range shaded behind it and said (#537).
 */

import { CORRIDOR_FROM } from '../../data/holoceneTemperature';
import { pathColour, WARMING_LEVELS } from '../../data/warmingTypes';
import { isAhead } from '../../time/present';
import { element } from '../../ui/dom';
import { dragYears } from './stripDrag';
import { pathPoints, type StripPaths } from './stripPaths';
import { celsiusText, INDUSTRY, stripRange, type TemperatureStripView } from './temperatureModel';
import { LEVELS_BEHIND } from './warmingMarks';
import './temperatureStrip.css';

const NS = 'http://www.w3.org/2000/svg';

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

/** The paths under the records: the picked path's range, then each path's line in its colour. */
function pathParts(paths: StripPaths, scale: ReturnType<typeof scales>): SVGElement[] {
  const { lines, range } = pathPoints(paths, scale);
  const picked = lines.find(({ role }) => role === 'picked');
  return [
    ...(range === '' || picked === undefined
      ? []
      : [
          svgNode('polygon', {
            class: 'temperature-range',
            points: range,
            fill: pathColour(picked.id),
          }),
        ]),
    ...lines.map(({ id, role, drawn }) =>
      svgNode('polyline', {
        class: `temperature-path is-${role}`,
        'data-path': id,
        points: drawn,
        stroke: pathColour(id),
      }),
    ),
  ];
}

/** Each record's own range, behind every line: wider the less there is to go on. */
function rangeParts(view: TemperatureStripView, { x, y }: ReturnType<typeof scales>): SVGElement[] {
  const at = (year: number, celsius: number): string =>
    `${x(year).toFixed(1)},${y(celsius).toFixed(1)}`;
  return view.ranges.map(({ id, points }) => {
    const top = points.map(([year, , most]) => at(year, most));
    const bottom = points.map(([year, least]) => at(year, least)).reverse();
    return svgNode('polygon', {
      class: `temperature-record-range is-${id}`,
      points: [...top, ...bottom].join(' '),
    });
  });
}

/**
 * The strip's lines, the 1850–1900 level and the corridor, in its 1000 × 100 box. The paths go
 * under the records, so the years measured since 2015 are drawn over them.
 */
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
  // The warming levels (#2183), named in the row under the strip, where the scale reaches them.
  const { high } = stripRange(view);
  for (const level of [...LEVELS_BEHIND, ...WARMING_LEVELS]) {
    if (level >= high) continue;
    parts.push(
      svgNode('line', {
        class: 'temperature-level',
        'data-level': String(level),
        x1: '0',
        x2: '1000',
        y1: y(level).toFixed(1),
        y2: y(level).toFixed(1),
      }),
    );
  }
  // How warm it is now, on the same scale: across from the last full year measured.
  const latest = view.lines.find(({ id }) => id === 'hadcrut5')?.points.at(-1);
  if (latest !== undefined && isAhead(view.last)) {
    parts.push(
      svgNode('line', {
        class: 'temperature-now',
        x1: x(latest[0]).toFixed(1),
        x2: '1000',
        y1: y(latest[1]).toFixed(1),
        y2: y(latest[1]).toFixed(1),
      }),
    );
  }
  if (view.paths !== null) parts.push(...pathParts(view.paths, { x, y }));
  parts.push(...rangeParts(view, { x, y }));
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
  dragYears(plot, () => shown, onYear);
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
      const key = `${String(view.first)}:${String(view.last)}:${String(view.corridor !== null)}:${view.paths?.key ?? ''}`;
      if (key === drawn) return;
      drawn = key;
      svg.replaceChildren(...stripParts(view));
      const { low, high: top } = stripRange(view);
      const share = (celsius: number): string =>
        `${String(((top - celsius) / (top - low)) * 100)}%`;
      // The highest any line reaches, the paths' included: the scale's upper mark.
      const highest = Math.max(
        ...view.lines.flatMap(({ points }) => points.map(([, c]) => c)),
        ...(view.paths?.lines ?? []).flatMap(({ points }) => points.map(([, c]) => c)),
      );
      high.textContent = celsiusText(highest);
      high.style.top = share(highest);
      zero.style.top = share(0);
    },
  };
}
