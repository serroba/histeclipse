/** Each series has its own scale. Display only years present in its source. */
import { element } from '../../ui/dom';
import { svg } from '../../ui/seaLevelChart';
import { elementAt } from '../../util/arrays';

export function productionChart(
  record: { first: number; last: number; output: number[] },
  amount: (value: number) => string,
  label: string,
  go: (year: number) => void,
): { root: HTMLElement; show(year: number): string | null } {
  const { first, last, output } = record;
  const peak = Math.max(...output);
  const x = (i: number) => (8 + (264 * i) / (last - first)).toFixed(2);
  const y = (v: number) => (64 - (59 * v) / peak).toFixed(2);
  const plot = svg('svg', {
    viewBox: '0 0 280 66',
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
  });
  const path = 'M' + output.map((v, i) => x(i) + ',' + y(v)).join('L');
  const cursor = svg('line', { y1: '0', y2: '66', stroke: 'white', 'stroke-width': '1.5' });
  plot.append(
    svg('path', { d: path + 'L272,64L8,64Z', fill: '#164460' }),
    svg('path', { d: path, class: 'energy-line' }),
    cursor,
  );
  const slider = element('input', {
    type: 'range',
    min: String(first),
    max: String(last),
    step: '1',
    'aria-label': label,
  });
  slider.oninput = () => {
    go(Number(slider.value));
  };
  const root = element(
    'div',
    {},
    element('div', { class: 'energy-plot' }, plot, slider),
    element(
      'div',
      { class: 'energy-axis' },
      element('span', {}, String(first)),
      element('span', {}, '0–' + amount(peak)),
      element('span', {}, String(last)),
    ),
  );
  return {
    root,
    show(year: number) {
      root.hidden = year < first || year > last;
      if (root.hidden) return null;
      const value = amount(elementAt(output, year - first));
      slider.value = String(year);
      slider.setAttribute('aria-valuetext', String(year) + ', ' + value);
      cursor.setAttribute('x1', x(year - first));
      cursor.setAttribute('x2', x(year - first));
      return value;
    },
  };
}
