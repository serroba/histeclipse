/**
 * Built-up land's key (#2349), in a line over the years' track: how much of the ground each
 * colour stands for, and which year's map it is.
 */

import { element } from '../../ui/dom';
import type { FeatureContext } from '../feature';
import { scaleColour } from './colours';
import './key.css';

/** Where the scale's colours are read off for its bar. */
const ALONG = [0, 0.25, 0.5, 0.75, 1];

export interface BuiltUpKey {
  /** The year of the map shown; null hides the key. */
  show(mapped: number | null): void;
}

export function builtUpKey(context: FeatureContext<'overPage'>): BuiltUpKey {
  const bar = element('span', { class: 'built-up-scale', 'aria-hidden': 'true' });
  const colours = ALONG.map((at) => `rgb(${scaleColour(at).slice(0, 3).join(' ')})`);
  bar.style.background = `linear-gradient(to right, ${colours.join(', ')})`;
  // Colours follow the share's square root: half way along is a quarter of the ground.
  const ticks = ['0', '25%', '100%'].map((tick) => element('span', {}, tick));
  const unit = element('span', {});
  // The ways of life's key's class with its own, so the bar folds and hides them together.
  const root = element(
    'div',
    {
      class: 'ways-legend built-up-key',
      role: 'group',
      'aria-label': 'Built-up land',
      'data-testid': 'built-up-key',
      hidden: '',
    },
    element(
      'span',
      { class: 'built-up-ramp' },
      bar,
      element('span', { class: 'built-up-ticks' }, ...ticks),
    ),
    unit,
  );
  context.overPage.add(root, 'years');
  return {
    show(mapped) {
      root.hidden = mapped === null;
      if (mapped !== null)
        unit.textContent = `of the ground built or paved over by ${String(mapped)}`;
    },
  };
}
