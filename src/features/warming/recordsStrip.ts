/**
 * Under the years' slider while Temperature records is on (#526, #2245): every record of global
 * surface temperature since 1850 on one chart, each year under its place on the slider, with the
 * band where they spread, a fainter one as far as their own uncertainty reaches (#537), the 1850–1900 mean and the year shown marked; under it, from 1950, El
 * Niño and La Niña by each of NOAA's indices (#890). Below, each record's colour and that year's
 * range; folded, what El Niño or La Niña was on and whom to credit (each in full in the Why).
 */

import { pathColour } from '../../data/warmingTypes';
import { curveDetail } from '../../ui/curveDetail';
import { element } from '../../ui/dom';
import { stripRows } from '../../ui/ensoStrips';
import { CHART_HEIGHT, CHART_WIDTH, type RecordsChart } from './chartModel';
import './warming.css';

const SVG = 'http://www.w3.org/2000/svg';

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Readonly<Record<string, string>>,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function drawn(chart: RecordsChart): SVGSVGElement {
  const root = svg('svg', {
    viewBox: `0 0 ${String(CHART_WIDTH)} ${String(CHART_HEIGHT)}`,
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
    class: 'records-chart',
  });
  const zero = String(chart.zeroY);
  root.append(
    ...(chart.ranges === '' ? [] : [svg('path', { d: chart.ranges, class: 'records-ranges' })]),
    svg('path', { d: chart.band, class: 'records-band' }),
    svg('line', { x1: '0', x2: String(CHART_WIDTH), y1: zero, y2: zero, class: 'records-zero' }),
    ...chart.lines.map((line) =>
      svg('path', { d: line.d, class: `records-line is-${line.id} is-${line.kind}` }),
    ),
  );
  if (chart.paths) {
    root.append(
      ...chart.paths.bands.map(({ id, points }) =>
        svg('polygon', {
          class: 'records-projection-band',
          points,
          fill: pathColour(id),
          'data-path': id,
        }),
      ),
      ...chart.paths.lines.map(({ id, role, drawn: points }) =>
        svg('polyline', {
          class: 'records-path is-' + role,
          points,
          stroke: pathColour(id),
          'data-path': id,
        }),
      ),
    );
  }
  if (chart.cursorX !== null) {
    const at = String(chart.cursorX);
    root.append(
      svg('line', { x1: at, x2: at, y1: '0', y2: String(CHART_HEIGHT), class: 'records-cursor' }),
    );
  }
  if (chart.cursorX !== null && chart.projectionY !== null) {
    // A round cap stays circular even as the SVG stretches to fill a phone.
    const point = 'M' + String(chart.cursorX) + ',' + String(chart.projectionY) + 'h0';
    root.append(svg('path', { d: point, class: 'records-point' }));
  }
  return root;
}

interface RecordsView {
  readonly chart: RecordsChart;
  /** The records' names, in the chart's order, for its key. */
  readonly names: readonly { readonly id: string; readonly name: string }[];
  readonly text: string;
  readonly reading?: string;
  /** What El Niño and La Niña did that year, or null before 1950 or until loaded. */
  readonly enso: string | null;
}

export interface RecordsStrip {
  readonly root: HTMLElement;
  /** What is dragged along to pick a year. */
  readonly plot: HTMLElement;
  /** Draw it; null takes it away. */
  render(view: RecordsView | null): void;
}

export function createRecordsStrip(): RecordsStrip {
  const plot = element('div', { class: 'records-plot' });
  const key = element('ul', { class: 'records-key', 'aria-label': 'The records' });
  const said = element('p', { class: 'records-said', 'aria-live': 'polite' });
  const note = element(
    'p',
    { class: 'records-projection-note', hidden: '' },
    'Dashed lines show IPCC AR6 warming projections. Shading shows the very likely range for the selected paths.',
  );
  const enso = element('p', { class: 'records-enso' });
  const root = element(
    'section',
    { class: 'records-strip', 'aria-label': 'Temperature records side by side', hidden: '' },
    plot,
    element('p', { class: 'records-caption' }, 'Global temperature, °C above 1850–1900'),
    said,
    note,
    key,
    element(
      'details',
      { class: 'records-more' },
      element('summary', {}, 'El Niño, La Niña and whose records'),
      enso,
      element(
        'p',
        { class: 'records-credit' },
        'Met Office; Berkeley Earth; NOAA NCEI; NASA GISS; Copernicus C3S (ERA5); JMA (JRA-3Q). Shaded: where they spread; fainter, as far as their own 95% ranges reach, where they give one. Under it, El Niño (red) and La Niña (blue) by NOAA’s indices.',
      ),
    ),
  );
  const reading = curveDetail(root, 'Warming');
  let drawnFor = '';
  return {
    root,
    plot,
    render(view) {
      root.hidden = view === null;
      if (view === null) return;
      reading.textContent = view.reading ?? '';
      said.textContent = view.text;
      enso.textContent = view.enso;
      enso.hidden = view.enso === null;
      const { chart } = view;
      note.hidden = chart.paths === null;
      plot.classList.toggle('has-paths', chart.paths !== null);
      const at = [
        chart.first,
        chart.last,
        chart.cursorX,
        chart.strips.length,
        chart.paths?.key,
      ].join(':');
      if (at === drawnFor) return;
      drawnFor = at;
      plot.replaceChildren(drawn(chart), ...stripRows(chart.strips, CHART_WIDTH, chart.cursorX));
      key.replaceChildren(
        ...view.names.map(({ id, name }) =>
          element('li', { class: `is-${id}` }, element('span', { class: 'records-swatch' }), name),
        ),
      );
    },
  };
}
