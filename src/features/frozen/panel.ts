/**
 * Beside the globe while Ice and snow is on (#529): four small charts on the same years, the ice
 * on land, the sea ice, the snow and the permafrost, the year shown marked on each, with every
 * line's value that year in its key, what the land ice lost, and whom to credit.
 */

import type { LayerFactory } from '../../globe/layerHost';
import { element } from '../../ui/dom';
import { joinGlobePanels } from '../../ui/globePanels';
import type { PlaceKey } from './placeKey';
import { CHART_HEIGHT, CHART_WIDTH, type IceChart, type IceView } from './chartModel';
import './frozen.css';

const SVG = 'http://www.w3.org/2000/svg';

function svg(tag: string, attributes: Readonly<Record<string, string>>): SVGElement {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function drawn(chart: IceChart, cursorX: number | null): SVGElement {
  const root = svg('svg', {
    viewBox: `0 0 ${String(CHART_WIDTH)} ${String(CHART_HEIGHT)}`,
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
    class: 'frozen-chart',
  });
  const zero = String(chart.zeroY);
  root.append(
    svg('line', { x1: '0', x2: String(CHART_WIDTH), y1: zero, y2: zero, class: 'frozen-zero' }),
    ...chart.lines.flatMap(({ id, band }) =>
      band === undefined ? [] : [svg('path', { d: band, class: `frozen-band is-${id}` })],
    ),
    ...chart.lines.map(({ id, d }) => svg('path', { d, class: `frozen-line is-${id}` })),
  );
  if (cursorX !== null) {
    const at = String(cursorX);
    root.append(
      svg('line', { x1: at, x2: at, y1: '0', y2: String(CHART_HEIGHT), class: 'frozen-cursor' }),
    );
  }
  return root;
}

function figure(chart: IceChart, view: IceView): HTMLElement {
  return element(
    'figure',
    { class: 'frozen-figure', 'data-chart': chart.id },
    element('figcaption', {}, `${chart.title} (${chart.unit})`),
    drawn(chart, view.cursorX),
    element(
      'ul',
      { class: 'frozen-key' },
      ...chart.key.map(({ id, name, value }) =>
        element(
          'li',
          { class: `is-${id}` },
          element('span', { class: 'frozen-swatch' }),
          `${name} `,
          element('strong', {}, value),
        ),
      ),
    ),
  );
}

/** The panel; null takes it away. */
export const frozenPanel: LayerFactory<
  (IceView & { readonly places: readonly PlaceKey[] }) | null
> = (host) => {
  const key = element('ul', { class: 'ice-key', 'aria-label': 'On the globe' });
  const charts = element('div', {});
  const original = element('div');
  const ranges = element(
    'details',
    { class: 'frozen-ranges' },
    element('summary', {}, 'How sure are the ice losses?'),
    original,
    element(
      'p',
      { class: 'frozen-credit' },
      'Shading and ± show one standard deviation from IMBIE. Greenland starts in 1971 and Antarctica in 1979. Resetting both to 1999 would change the uncertainty. The glacier record gives errors for yearly changes only.',
    ),
  );
  const years = element('p', { class: 'frozen-years', 'aria-hidden': 'true' });
  const text = element('p', { class: 'frozen-said', 'aria-live': 'polite' });
  const root = element(
    'section',
    {
      class: 'frozen-panel',
      'aria-label': 'Ice and snow',
      'data-testid': 'frozen-panel',
      hidden: '',
    },
    // First, beside the button that folds the panel: the charts keep its whole width.
    text,
    key,
    charts,
    years,
    ranges,
    element(
      'p',
      { class: 'frozen-credit' },
      'IMBIE; GlaMBIE (WGMS); NSIDC; Rutgers Global Snow Lab; ESA CCI Permafrost; GTN-P.',
    ),
  );
  joinGlobePanels(host.container, root, 2);
  return {
    update(view) {
      root.hidden = view === null;
      if (view === null) return;
      key.replaceChildren(
        ...view.places.map(({ mark, words }) =>
          element('li', {}, element('span', { class: `ice-key-${mark}` }), words),
        ),
      );
      charts.replaceChildren(...view.charts.map((chart) => figure(chart, view)));
      original.replaceChildren(figure(view.sheets, view));
      years.replaceChildren(
        element('span', {}, String(view.first)),
        element('span', {}, String(view.last)),
      );
      text.textContent = view.text;
    },
  };
};
