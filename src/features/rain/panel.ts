/**
 * Beside the globe while Rain, drought and heat is on (#530): the map picked, its colours, what
 * it says, the trend at the place picked, and a chart of the years behind it.
 */

import { RAIN_MAPS, type RainMapId } from '../../data/rainMaps';
import type { LayerFactory } from '../../globe/layerHost';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { joinGlobePanels } from '../../ui/globePanels';
import { CHART_HEIGHT, CHART_WIDTH, WORDING, type RainChart } from './rainModel';
import './rain.css';

const SVG = 'http://www.w3.org/2000/svg';

function svg(tag: string, attributes: Readonly<Record<string, string>>): SVGElement {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

export interface RainPanelView {
  readonly picked: RainMapId;
  /** What the map says, or that it is loading. */
  readonly text: string;
  readonly map: {
    readonly bound: number;
    readonly chart: RainChart;
    /** The trend at the place picked, if one is. */
    readonly place: string | null;
  } | null;
}

function picker(pick: (id: RainMapId) => void): HTMLSelectElement {
  const groups = new Map<string, HTMLElement>();
  for (const id of RAIN_MAPS) {
    const { group, label } = WORDING[id];
    const list = groups.get(group) ?? element('optgroup', { label: group });
    list.append(element('option', { value: id }, label));
    groups.set(group, list);
  }
  const select = element(
    'select',
    { class: 'rain-pick', 'aria-label': 'Which map' },
    ...groups.values(),
  );
  select.addEventListener('change', () => {
    const id = RAIN_MAPS.find((each) => each === select.value);
    if (id !== undefined) pick(id);
  });
  return select;
}

function legend(picked: RainMapId, bound: number): HTMLElement {
  const { scale, unit, ends } = WORDING[picked];
  const colours = [scale.falling, scale.level, scale.rising].map((rgb) => `rgb(${rgb.join(' ')})`);
  const bar = element('span', { class: 'rain-scale' });
  bar.style.background = `linear-gradient(to right, ${colours.join(', ')})`;
  return element(
    'div',
    { class: 'rain-legend' },
    bar,
    element(
      'div',
      { class: 'rain-ends' },
      element('span', {}, `−${String(bound)} ${ends[0]}`),
      element('span', {}, unit),
      element('span', {}, `+${String(bound)} ${ends[1]}`),
    ),
  );
}

function drawn({ lines, zeroY, band, cursorX }: RainChart): SVGElement {
  const root = svg('svg', {
    viewBox: `0 0 ${String(CHART_WIDTH)} ${String(CHART_HEIGHT)}`,
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
    class: 'rain-chart',
  });
  const height = String(CHART_HEIGHT);
  const zero = String(zeroY);
  const [from, to] = band;
  root.append(
    svg('rect', { x: String(from), y: '0', width: String(to - from), height, class: 'rain-band' }),
    svg('line', { x1: '0', x2: String(CHART_WIDTH), y1: zero, y2: zero, class: 'rain-zero' }),
    ...lines.map(({ id, d }) => svg('path', { d, class: `rain-line is-${id}` })),
  );
  if (cursorX !== null) {
    const at = String(cursorX);
    root.append(svg('line', { x1: at, x2: at, y1: '0', y2: height, class: 'rain-cursor' }));
  }
  return root;
}

function figure(chart: RainChart): HTMLElement {
  return element(
    'figure',
    { class: 'rain-figure' },
    element('figcaption', {}, chart.title),
    drawn(chart),
    element(
      'p',
      { class: 'rain-years', 'aria-hidden': 'true' },
      element('span', {}, String(chart.first)),
      element('span', {}, String(chart.last)),
    ),
    element(
      'ul',
      { class: 'rain-key' },
      ...chart.key.map(({ id, name, value }) =>
        element(
          'li',
          { class: `is-${id}` },
          element('span', { class: 'rain-swatch' }),
          element('span', {}, name),
          element('strong', {}, value),
        ),
      ),
    ),
  );
}

/** The panel; `pick` hears the map chosen. Null takes it away. */
export function rainPanel(pick: (id: RainMapId) => void): LayerFactory<RainPanelView | null> {
  return (host) => {
    const select = picker(pick);
    const text = element('p', { class: 'rain-said', 'aria-live': 'polite' });
    const body = element('div', {});
    const root = element(
      'section',
      {
        class: 'rain-panel',
        'aria-label': 'Rain, drought and heat',
        'data-testid': 'rain-panel',
        hidden: '',
      },
      select,
      text,
      body,
    );
    joinGlobePanels(host.container, root, 3);
    return {
      update(view) {
        root.hidden = view === null;
        if (view === null) return;
        const { picked, map } = view;
        select.value = picked;
        text.textContent = view.text;
        body.replaceChildren(
          ...(map === null
            ? []
            : [
                legend(picked, map.bound),
                element(
                  'p',
                  { class: 'rain-place', 'aria-live': 'polite' },
                  map.place ?? 'Tap the globe for the trend at a place.',
                ),
                figure(map.chart),
              ]),
          element('p', { class: 'rain-credit' }, ...citedText(WORDING[picked].credit)),
        );
      },
    };
  };
}
