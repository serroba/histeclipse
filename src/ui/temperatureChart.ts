/**
 * Global temperature through deep time, drawn above the slider as the sea level is (#534): one
 * line per source, so where they part is seen. PhanDA is one value a geological stage, drawn as
 * steps with its 5–95% range; the models are the means of their maps. CENOGRID's oxygen isotopes
 * are no temperature, so they have a lane of their own, once the bar is close enough to read it.
 *
 * Colours: the reference palette's dark categorical slots, as the sea level's.
 */

import { TEMPERATURE_MODEL_LABELS } from '../deepTime/temperatureModels';
import {
  laneShown,
  modelMeans,
  partText,
  stageSteps,
  temperatureReadings,
  type Points,
  type Source,
  type Span,
  type TemperatureRecords,
} from '../deepTime/temperatureRecords';
import { citedText } from './citedText';
import { element } from './dom';
import {
  CHART_HEIGHT,
  CHART_WIDTH,
  columnPoints,
  kaAt,
  path,
  svg,
  swatch,
  xOf,
  yOf,
  type ChartFrame,
} from './seaLevelChart';
import './temperatureChart.css';

const COLOURS: Readonly<Record<Source, string>> = {
  phanda: '#d95926',
  scotese: '#3987e5',
  cesm: '#199e70',
  cenogrid: '#c98500',
};

const LABELS: Readonly<Record<Source, string>> = {
  phanda: 'PhanDA, [Judd et al. 2024](judd2024)',
  scotese: '[Scotese 2022](scotese2022)',
  cesm: TEMPERATURE_MODEL_LABELS.cesm,
  cenogrid: 'CENOGRID, [Westerhold et al. 2020](westerhold2020)',
};

/** Over a longer bar, Earth's whole history, the chart would be a smudge at its end. */
const LONGEST_MA = 1000;
/** The room a label needs above its line, of CHART_HEIGHT. */
const LABEL_ROOM = 12;

export interface TemperatureChart {
  /** The chart, to sit directly above the slider. */
  readonly chart: HTMLElement;
  /** Each source's value at the moment shown. */
  readonly legend: HTMLElement;
  render(records: TemperatureRecords | null, ma: number, oldest: number, youngest: number): void;
}

const placed = (points: Points, frame: ChartFrame): Points =>
  points.map(([ma, value]) => [xOf(ma * 1000, frame), yOf(value, frame)]);

function frameOf(values: readonly number[], [oldest, youngest]: Span): ChartFrame {
  const [lowest, highest] = [Math.min(...values), Math.max(...values)];
  const pad = (highest - lowest) * 0.06 || 1;
  return {
    oldestKa: oldest * 1000,
    youngestKa: youngest * 1000,
    minMetres: lowest - pad,
    maxMetres: highest + pad,
  };
}

/** The lines of the span, PhanDA's band under them, and the frame they are drawn in. */
function drawn(records: TemperatureRecords, span: Span) {
  const { stages } = records;
  const steps = (value: 'mean' | 'low' | 'high'): Points =>
    stages === null ? [] : stageSteps(stages, span, value);
  const lines = (['scotese', 'cesm'] as const).flatMap((source) => {
    const index = records[source];
    return index === null ? [] : [{ source, points: modelMeans(index, span) }];
  });
  const all = [{ source: 'phanda' as const, points: steps('mean') }, ...lines].filter(
    ({ points }) => points.length > 0,
  );
  const [low, high] = [steps('low'), steps('high')];
  const values = [...all.map(({ points }) => points), low, high].flat().map(([, value]) => value);
  if (values.length === 0) return null;
  const frame = frameOf(values, span);
  const curves = all.map(({ source, points }) =>
    svg('path', {
      d: path(placed(points, frame)),
      stroke: COLOURS[source],
      class: 'sea-line',
      'data-series': source,
    }),
  );
  const band =
    low.length === 0
      ? []
      : [
          svg('path', {
            d: `${path([...placed(high, frame), ...placed(low, frame).toReversed()])}Z`,
            fill: COLOURS.phanda,
            class: 'sea-band',
          }),
        ];
  return { frame, nodes: [...band, ...curves] };
}

/** The tens of degrees within the frame: a line across for each, and its label. */
function grid(frame: ChartFrame): { readonly lines: SVGElement[]; readonly labels: HTMLElement[] } {
  const tens = [0, 10, 20, 30, 40].filter(
    (value) => value > frame.minMetres && value < frame.maxMetres,
  );
  return {
    lines: tens.map((value) => {
      const y = yOf(value, frame).toFixed(1);
      return svg('line', { class: 'sea-today', x1: '0', x2: String(CHART_WIDTH), y1: y, y2: y });
    }),
    // None at the very top, where it would run off the chart.
    labels: tens
      .filter((value) => yOf(value, frame) > LABEL_ROOM)
      .map((value) => {
        const label = element('span', { class: 'deep-means-tick' }, `${String(value)} °C`);
        label.style.top = `${((100 * yOf(value, frame)) / CHART_HEIGHT).toFixed(1)}%`;
        return label;
      }),
  };
}

function drawing(name: string, label: string): SVGSVGElement {
  return svg('svg', {
    class: name,
    viewBox: `0 0 ${String(CHART_WIDTH)} ${String(CHART_HEIGHT)}`,
    preserveAspectRatio: 'none',
    role: 'img',
    'aria-label': label,
  });
}

const cursorLine = (): SVGLineElement =>
  svg('line', { class: 'sea-cursor', y1: '0', y2: String(CHART_HEIGHT) });

/** The isotopes over the span, warmer upwards, so against their sign. */
function isotopeLine(isotopes: Points, span: Span): SVGElement {
  const inside = isotopes.filter(([ma]) => ma >= span[1] && ma <= span[0]);
  const up = inside.map(([, value]) => -value);
  const ages = inside.map(([ma]) => ma * 1000);
  const points = columnPoints(ages, up, frameOf(up, span));
  return svg('path', { d: path(points), stroke: COLOURS.cenogrid, class: 'sea-line' });
}

/** The chart's elements, empty. */
function parts() {
  const means = drawing(
    'deep-means',
    'Global mean temperature through deep time, by the sources in the key',
  );
  const lane = drawing(
    'deep-isotopes',
    'Oxygen isotopes of the deep sea over the last 67 million years, warmer or less ice upwards',
  );
  const [marks, laneMarks] = [svg('g'), svg('g')];
  const cursors = [cursorLine(), cursorLine()] as const;
  means.append(marks, cursors[0]);
  lane.append(laneMarks, cursors[1]);
  const labels = element('div', { class: 'deep-means-axis', 'aria-hidden': 'true' });
  const title = 'Deep-sea oxygen isotopes: up is warmer, or less ice';
  const laneBox = element(
    'div',
    { class: 'deep-isotopes-box', hidden: '' },
    element('p', { class: 'deep-isotopes-title' }, title),
    lane,
  );
  const tip = element('div', { class: 'sea-tip', hidden: '' });
  const chart = element(
    'div',
    { class: 'sea-chart-box', hidden: '', 'data-testid': 'temperature-chart' },
    element('div', { class: 'deep-means-plot' }, means, labels),
    laneBox,
    tip,
  );
  return { chart, means, marks, laneMarks, cursors, labels, laneBox, tip };
}

/** Every source's name and value at a moment, the names without their links: for the tip. */
function tipLines(records: TemperatureRecords, ma: number): HTMLElement[] {
  return [
    element('strong', {}, `${ma.toFixed(1)} Ma`),
    ...temperatureReadings(records, ma).map(({ source, text }) => {
      const name = element('span', {}, ...citedText(LABELS[source])).textContent;
      return element('div', {}, `${name}: ${text}`);
    }),
  ];
}

function legendItems(records: TemperatureRecords, ma: number): HTMLElement[] {
  const readings = temperatureReadings(records, ma);
  return [
    element('li', { class: 'sea-legend-title' }, 'Global mean, by source:'),
    ...readings.map(({ source, text }) =>
      element(
        'li',
        { 'data-series': source },
        swatch(COLOURS[source]),
        element('span', {}, ...citedText(LABELS[source])),
        element('span', { class: 'sea-value' }, text),
      ),
    ),
    element('li', { class: 'sea-value' }, partText(readings)),
  ];
}

export function createTemperatureChart(handlers: { onMa(ma: number): void }): TemperatureChart {
  const { chart, means, marks, laneMarks, cursors, labels, laneBox, tip } = parts();
  const legend = element('ul', {
    class: 'sea-legend',
    hidden: '',
    'data-testid': 'temperature-records',
  });
  /** What is drawn, and in what frame; null while nothing is. */
  let shown: { readonly records: TemperatureRecords; readonly frame: ChartFrame } | null = null;
  let drawnFor: { readonly records: TemperatureRecords; readonly span: string } | null = null;

  const maUnder = (event: MouseEvent, frame: ChartFrame): number => {
    const box = means.getBoundingClientRect();
    return kaAt(((event.clientX - box.left) / box.width) * CHART_WIDTH, frame) / 1000;
  };
  chart.addEventListener('pointermove', (event) => {
    if (shown === null) return;
    tip.replaceChildren(...tipLines(shown.records, maUnder(event, shown.frame)));
    tip.hidden = false;
    const box = means.getBoundingClientRect();
    const half = tip.offsetWidth / 2;
    const x = Math.min(Math.max(event.clientX - box.left, half), Math.max(half, box.width - half));
    tip.style.left = `${String(x)}px`;
  });
  chart.addEventListener('pointerleave', () => {
    tip.hidden = true;
  });
  chart.addEventListener('click', (event) => {
    if (shown !== null) handlers.onMa(maUnder(event, shown.frame));
  });

  function redraw(records: TemperatureRecords, span: Span): void {
    const lines = span[0] > LONGEST_MA ? null : drawn(records, span);
    shown = lines === null ? null : { records, frame: lines.frame };
    chart.hidden = lines === null;
    if (lines === null) return;
    const across = grid(lines.frame);
    marks.replaceChildren(...across.lines, ...lines.nodes);
    labels.replaceChildren(...across.labels);
    const { isotopes } = records;
    const close = isotopes !== null && laneShown(span, isotopes);
    laneBox.hidden = !close;
    if (close) laneMarks.replaceChildren(isotopeLine(isotopes, span));
  }

  function moveCursors(ma: number): void {
    if (shown === null) return;
    const x = xOf(ma * 1000, shown.frame).toFixed(1);
    for (const cursor of cursors) {
      cursor.setAttribute('x1', x);
      cursor.setAttribute('x2', x);
    }
  }

  return {
    chart,
    legend,
    render(records, ma, oldest, youngest) {
      legend.hidden = records === null;
      if (records === null) {
        chart.hidden = true;
        shown = null;
        drawnFor = null;
        return;
      }
      const span = `${String(oldest)}:${String(youngest)}`;
      if (drawnFor?.records !== records || drawnFor.span !== span) {
        drawnFor = { records, span };
        redraw(records, [oldest, youngest]);
      }
      moveCursors(ma);
      legend.replaceChildren(...legendItems(records, ma));
    },
  };
}
