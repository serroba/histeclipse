/**
 * Beside the globe while Ocean oxygen is on (#531): its colours, what the map says, the change at
 * the place picked and by depth, what to mind, and whom to credit.
 */

import { OXYGEN_SCALE } from '../../data/trendColours';
import type { LayerFactory } from '../../globe/layerHost';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { joinGlobePanels } from '../../ui/globePanels';
import type { OxygenDepth } from './oxygenModel';
import './oceanOxygen.css';

export interface OceanOxygenView {
  /** What the map says, or that it is loading. */
  readonly text: string;
  readonly map: {
    /** The change at which the colours stop, g under a square metre each decade. */
    readonly most: number;
    readonly depths: readonly OxygenDepth[];
    /** The change at the place picked, if one is. */
    readonly place: string | null;
  } | null;
}

function legend(most: number): HTMLElement {
  const { falling, level, rising } = OXYGEN_SCALE;
  const colours = [falling, level, rising].map((rgb) => `rgb(${rgb.join(' ')})`);
  const bar = element('span', { class: 'ocean-oxygen-scale' });
  bar.style.background = `linear-gradient(to right, ${colours.join(', ')})`;
  return element(
    'div',
    { class: 'ocean-oxygen-legend' },
    bar,
    element(
      'div',
      { class: 'ocean-oxygen-ends' },
      element('span', {}, `${String(most)} g less`),
      element('span', {}, 'per m², each decade'),
      element('span', {}, `${String(most)} g more`),
    ),
  );
}

function depthList(depths: readonly OxygenDepth[]): HTMLElement {
  return element(
    'dl',
    { class: 'ocean-oxygen-depths', 'aria-label': 'Change each decade, by depth' },
    ...depths.flatMap(({ depth, change }) => [element('dt', {}, depth), element('dd', {}, change)]),
  );
}

/** The panel; null takes it away. */
export const oceanOxygenPanel: LayerFactory<OceanOxygenView | null> = (host) => {
  const text = element('p', { 'aria-live': 'polite', class: 'ocean-oxygen-said' });
  const body = element('div', {});
  const root = element(
    'section',
    {
      class: 'ocean-oxygen-panel',
      'aria-label': 'Ocean oxygen',
      'data-testid': 'ocean-oxygen-panel',
      hidden: '',
    },
    element('p', { class: 'ocean-oxygen-title' }, 'Where the sea has lost oxygen'),
    text,
    element(
      'p',
      { class: 'ocean-oxygen-note' },
      ...citedText(
        'Not settled: version 2.1 of the data gave 0.8% each decade, for 2004–2022 ([Sharp et al. 2023](sharp2023)).',
      ),
    ),
    body,
    element(
      'p',
      { class: 'ocean-oxygen-note' },
      ...citedText(
        'Neural networks fill the gaps between the floats’ and ships’ readings ([GOBAI-O₂ v2.3](gobaiO2)).',
      ),
    ),
  );
  joinGlobePanels(host.container, root, 3);
  return {
    update(view) {
      root.hidden = view === null;
      if (view === null) return;
      text.textContent = view.text;
      const { map } = view;
      body.replaceChildren(
        ...(map === null
          ? []
          : [
              legend(map.most),
              element(
                'p',
                { class: 'ocean-oxygen-place', 'aria-live': 'polite' },
                map.place ?? 'Tap the globe for the change at a place.',
              ),
              element('p', { class: 'ocean-oxygen-by' }, 'Change each decade, by depth'),
              depthList(map.depths),
            ]),
      );
    },
  };
};
