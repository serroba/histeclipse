/** A closer look at a short part of the boundaries chart, on the records' own scales. */
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { svg } from '../../ui/storyTreeDrawing';
import './recordPlot.css';

interface RecordLine {
  readonly label: string;
  readonly points: readonly (readonly [year: number, value: number, low: number, high: number])[];
}

interface Plot {
  readonly title: string;
  readonly years: readonly [number, number];
  readonly ticks: readonly (readonly [year: number, label: string])[];
  readonly values: readonly number[];
  readonly lines: readonly RecordLine[];
  readonly caption: string;
}

/** Each line starts and ends at its own observations. */
export function recordPlot({
  title,
  years: [start, end],
  ticks,
  values,
  lines,
  caption,
}: Plot): HTMLElement {
  const x = (year: number): string => (34 + (300 * (year - start)) / (end - start)).toFixed(2);
  const top = Math.max(...values);
  const bottom = Math.min(...values);
  const y = (value: number): string => (12 + (104 * (top - value)) / (top - bottom)).toFixed(2);
  const graph = svg('svg', { viewBox: '0 0 368 144', 'aria-hidden': 'true' });
  for (const value of values) {
    graph.append(
      svg('line', {
        x1: x(start),
        x2: x(end),
        y1: y(value),
        y2: y(value),
        class: value === 0 ? 'zero' : 'grid',
      }),
      svg('text', { x: '28', y: y(value), dy: '4', 'text-anchor': 'end' }, String(value)),
    );
  }
  for (const [year, label] of ticks) {
    graph.append(svg('text', { x: x(year), y: '135', 'text-anchor': 'middle' }, label));
  }
  const key = element('div', { class: 'record-key' });
  const paths: SVGPathElement[] = [];
  lines.forEach(({ label, points }, index) => {
    const style = index === 0 ? 'first' : 'second';
    const coordinates = (column: 1 | 2 | 3): string[] =>
      points.map((p) => `${x(p[0])},${y(p[column])}`);
    graph.append(
      svg('path', {
        class: `spread ${style}`,
        d: `M${coordinates(2).join('L')}L${coordinates(3).reverse().join('L')}Z`,
      }),
    );
    paths.push(svg('path', { class: `trace ${style}`, d: `M${coordinates(1).join('L')}` }));
    key.append(element('span', { class: style }, label));
  });
  graph.append(...paths);
  return element(
    'figure',
    { class: 'record-plot' },
    element('figcaption', {}, title),
    key,
    graph,
    element('p', {}, ...citedText(caption)),
  );
}

/** Keep the chart usable even if an optional comparison cannot load. */
export function recordDetails(
  label: string,
  load: () => Promise<HTMLElement[]>,
): HTMLDetailsElement {
  const body = element('div', { 'aria-live': 'polite' });
  const details = element(
    'details',
    { class: 'record-details' },
    element('summary', {}, label),
    body,
  );
  let requested = false;
  details.addEventListener('toggle', () => {
    if (!details.open || requested) return;
    requested = true;
    body.textContent = 'Loading records…';
    void load().then(
      (plots) => {
        body.replaceChildren(...plots);
      },
      () => {
        requested = false;
        body.textContent = 'Could not load these records. Close and reopen to try again.';
      },
    );
  });
  return details;
}
