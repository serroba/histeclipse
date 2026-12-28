/**
 * Ocean acidity's key (#504), in a line over the years' track: which of the three maps is shown,
 * with the way to the others, and what its colours stand for.
 */

import { ACIDITY_MAPS, type AcidityMap } from '../../data/acidityMaps';
import { element } from '../../ui/dom';
import type { FeatureContext } from '../feature';
import { scaleColour } from './colours';
import { AGAINST } from './said';
import './key.css';

const NAMES: Readonly<Record<AcidityMap, string>> = {
  change: 'Change',
  ph: 'pH',
  aragonite: 'Aragonite',
};
/** Read along the bar, evenly spaced from one of `ENDS` to the other. */
const TICKS: Readonly<Record<AcidityMap, readonly string[]>> = {
  change: ['−10%', '0', '+10', '+20', '+30'],
  ph: ['8.2', '8.1', '8.0', '7.9'],
  aragonite: ['5', '4', '3', '2', '1'],
};
const SAYS: Readonly<Record<AcidityMap, string>> = {
  change: `more acid than in ${AGAINST}`,
  ph: 'pH: lower is more acid',
  aragonite: 'saturation: less makes shells harder to build',
};
/** Where the scale's colours are read off for its bar. */
const ALONG = [0, 0.25, 0.5, 0.75, 1];

export interface AcidityKey {
  /** The map shown and the year it is of; no map hides the key, and no year says it waits. */
  show(map: AcidityMap | null, stays: number | null): void;
}

export function acidityKey(context: FeatureContext<'overPage'>): AcidityKey {
  const buttons = ACIDITY_MAPS.map((acidity) => {
    const button = element('button', { type: 'button', 'aria-pressed': 'false' }, NAMES[acidity]);
    button.addEventListener('click', () => {
      context.change((state) => ({ ...state, acidity }));
    });
    return [acidity, button] as const;
  });
  const bar = element('span', { class: 'acidity-scale', 'aria-hidden': 'true' });
  const colours = ALONG.map((at) => `rgb(${scaleColour(at).slice(0, 3).join(' ')})`);
  bar.style.background = `linear-gradient(to right, ${colours.join(', ')})`;
  const ticks = element('span', { class: 'acidity-ticks' });
  const says = element('span', {});
  // The ways of life's key's class with its own, so the bar folds and hides them together.
  const root = element(
    'div',
    {
      class: 'ways-legend acidity-key',
      role: 'group',
      'aria-label': 'Ocean acidity',
      'data-testid': 'acidity-key',
      hidden: '',
    },
    element('span', { class: 'acidity-picks' }, ...buttons.map(([, button]) => button)),
    element('span', { class: 'acidity-ramp' }, bar, ticks),
    says,
  );
  context.overPage.add(root, 'years');
  return {
    show(map, stays) {
      root.hidden = map === null;
      if (map === null) return;
      for (const [each, button] of buttons)
        button.setAttribute('aria-pressed', String(each === map));
      ticks.replaceChildren(...TICKS[map].map((tick) => element('span', {}, tick)));
      says.textContent = `${SAYS[map]}${stays === null ? '' : ` (map of ${String(stays)})`}`;
    },
  };
}
