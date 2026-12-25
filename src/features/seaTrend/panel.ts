/**
 * Beside the globe while Sea level rise is on (#528): its colours, what the map says, the rise at
 * the place picked, what to mind, and whom to credit.
 */

import type { LayerFactory } from '../../globe/layerHost';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { joinGlobePanels } from '../../ui/globePanels';
import { FALLING, FASTEST, RISING } from './seaTrendModel';
import './seaTrend.css';

export interface SeaTrendView {
  /** What the map says, or that it is loading. */
  readonly text: string;
  readonly map: {
    /** The world's average rise, mm a year, marked on the scale. */
    readonly mean: number;
    /** The rise at the place picked, if one is. */
    readonly place: string | null;
  } | null;
}

const css = (rgb: readonly number[]): string => `rgb(${rgb.join(' ')})`;

function legend(mean: number): HTMLElement {
  const fell = element('span', { class: 'sea-trend-fell' });
  fell.style.background = css(FALLING);
  const average = element('span', { class: 'sea-trend-average' });
  average.style.left = `${String((mean / FASTEST) * 100)}%`;
  const bar = element('span', { class: 'sea-trend-scale' }, average);
  bar.style.background = `linear-gradient(to right, ${RISING.map(css).join(', ')})`;
  return element(
    'div',
    { class: 'sea-trend-legend' },
    fell,
    bar,
    element('span', {}, 'fell'),
    element(
      'span',
      { class: 'sea-trend-ends' },
      element('span', {}, '0'),
      element('span', {}, `average ${mean.toFixed(1)}`),
      element('span', {}, `${String(FASTEST)}+ mm a year`),
    ),
  );
}

/** The panel; null takes it away. */
export const seaTrendPanel: LayerFactory<SeaTrendView | null> = (host) => {
  const text = element('p', { 'aria-live': 'polite', class: 'sea-trend-said' });
  const body = element('div', {});
  const root = element(
    'section',
    {
      class: 'sea-trend-panel',
      'aria-label': 'Sea level rise',
      'data-testid': 'sea-trend-panel',
      hidden: '',
    },
    element('p', { class: 'sea-trend-title' }, 'How fast the sea has risen'),
    text,
    body,
    element(
      'p',
      { class: 'sea-trend-note' },
      'The height of the water, not of the land: where a coast sinks, the sea gains on it faster. Less sure near coasts and ice.',
    ),
    element(
      'p',
      { class: 'sea-trend-note' },
      ...citedText(
        'Altimetry data are provided by [NOAA Laboratory for Satellite Altimetry](noaaLsa).',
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
              legend(map.mean),
              element(
                'p',
                { class: 'sea-trend-place', 'aria-live': 'polite' },
                map.place ?? 'Tap the globe for the rise at a place.',
              ),
            ]),
      );
    },
  };
};
