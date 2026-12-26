/** The charts under the ocean heat map (#527), drawn from their view. */

import { element } from '../../ui/dom';
import { CHART_WIDTH, HEAT_HEIGHT, IMBALANCE_HEIGHT, type HeatView } from './chartModel';

const SVG = 'http://www.w3.org/2000/svg';

function svg(tag: string, attributes: Readonly<Record<string, string>>): SVGElement {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

/** A chart of the years, with a line where nothing is gained or lost and one at the year shown. */
function chart(
  {
    name,
    height,
    zeroY,
    cursorX,
  }: Readonly<{
    name: string;
    height: number;
    zeroY: number;
    cursorX: number | null;
  }>,
  ...marks: readonly SVGElement[]
): SVGElement {
  const root = svg('svg', {
    viewBox: `0 0 ${String(CHART_WIDTH)} ${String(height)}`,
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
    class: `ocean-heat-chart is-${name}`,
  });
  const zero = String(zeroY);
  root.append(
    ...marks,
    svg('line', { x1: '0', x2: String(CHART_WIDTH), y1: zero, y2: zero, class: 'ocean-heat-zero' }),
  );
  if (cursorX !== null) {
    const at = String(cursorX);
    root.append(
      svg('line', { x1: at, x2: at, y1: '0', y2: String(height), class: 'ocean-heat-cursor' }),
    );
  }
  return root;
}

function keyRow(id: string, name: string, value: string): HTMLElement {
  return element(
    'li',
    { class: `is-${id}` },
    element('span', { class: 'ocean-heat-swatch' }),
    `${name} `,
    element('strong', {}, value),
  );
}

export function heatCharts(view: HeatView): HTMLElement[] {
  const { heat, gone, imbalance, cursorX } = view;
  const split = element('div', { class: 'ocean-heat-split', 'aria-hidden': 'true' });
  for (const { id, share } of gone.parts) {
    const part = element('span', { class: `is-${id}` });
    part.style.flexGrow = String(share);
    split.append(part);
  }
  return [
    element(
      'figure',
      { 'data-chart': 'heat' },
      element('figcaption', {}, heat.title),
      chart(
        { name: 'heat', height: HEAT_HEIGHT, zeroY: heat.zeroY, cursorX },
        ...heat.lines.map(({ id, range }) =>
          svg('path', { d: range, class: `ocean-heat-range is-${id}` }),
        ),
        ...heat.lines.map(({ id, d }) => svg('path', { d, class: `ocean-heat-line is-${id}` })),
      ),
      element(
        'ul',
        { class: 'ocean-heat-key' },
        ...heat.lines.map(({ id, name, value }) => keyRow(id, name, value)),
      ),
    ),
    element(
      'figure',
      { 'data-chart': 'imbalance' },
      element('figcaption', {}, 'Heat taken in but not given back, W/m²'),
      chart(
        { name: 'imbalance', height: IMBALANCE_HEIGHT, zeroY: IMBALANCE_HEIGHT, cursorX },
        svg('path', { d: imbalance.bars, class: 'ocean-heat-bars is-space' }),
      ),
      element(
        'p',
        { class: 'ocean-heat-years', 'aria-hidden': 'true' },
        element('span', {}, String(view.first)),
        element('span', {}, String(view.last)),
      ),
      element(
        'ul',
        { class: 'ocean-heat-key' },
        keyRow('space', 'Measured from space', imbalance.value),
      ),
    ),
    element(
      'figure',
      { 'data-chart': 'gone' },
      element('figcaption', {}, gone.title),
      split,
      element(
        'ul',
        { class: 'ocean-heat-key' },
        ...gone.parts.map(({ id, name, percent }) => keyRow(id, name, percent)),
      ),
    ),
  ];
}
