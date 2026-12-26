/**
 * Fertiliser's key (#2081), in a line over the years' track: which nutrient is mapped, with the
 * way to the other, and how much each colour stands for.
 */

import { NUTRIENTS, type Nutrient } from '../../data/nutrients';
import { element } from '../../ui/dom';
import type { FeatureContext } from '../feature';
import { scaleColour, TOP } from './colours';
import { MAPPED } from './said';
import './key.css';

const NAMES: Readonly<Record<Nutrient, string>> = {
  nitrogen: 'Nitrogen',
  phosphorus: 'Phosphorus',
};
/** Where the scale's colours are read off for its bar. */
const ALONG = [0, 0.25, 0.5, 0.75, 1];

export interface FertiliserKey {
  /** The nutrient mapped in the year shown; null hides the key. */
  show(nutrient: Nutrient | null, year: number): void;
}

export function fertiliserKey(context: FeatureContext<'overPage'>): FertiliserKey {
  const buttons = NUTRIENTS.map((nutrient) => {
    const button = element('button', { type: 'button', 'aria-pressed': 'false' }, NAMES[nutrient]);
    button.addEventListener('click', () => {
      context.change((state) => ({ ...state, nutrient }));
    });
    return [nutrient, button] as const;
  });
  const bar = element('span', { class: 'fertiliser-scale', 'aria-hidden': 'true' });
  const colours = ALONG.map((at) => `rgb(${scaleColour(at).slice(0, 3).join(' ')})`);
  bar.style.background = `linear-gradient(to right, ${colours.join(', ')})`;
  const [middle, top, unit] = [element('span', {}), element('span', {}), element('span', {})];
  // The ways of life's key's class with its own, so the bar folds and hides them together.
  const root = element(
    'div',
    {
      class: 'ways-legend fertiliser-key',
      role: 'group',
      'aria-label': 'Fertiliser',
      'data-testid': 'fertiliser-key',
      hidden: '',
    },
    element('span', { class: 'fertiliser-picks' }, ...buttons.map(([, button]) => button)),
    element(
      'span',
      { class: 'fertiliser-ramp' },
      bar,
      element('span', { class: 'fertiliser-ticks' }, element('span', {}, '0'), middle, top),
    ),
    unit,
  );
  context.overPage.add(root, 'years');
  return {
    show(nutrient, year) {
      root.hidden = nutrient === null;
      if (nutrient === null) return;
      for (const [each, button] of buttons)
        button.setAttribute('aria-pressed', String(each === nutrient));
      // Colours follow the rate's square root: half way along is a quarter of the top.
      middle.textContent = String(TOP[nutrient] / 4);
      top.textContent = `${String(TOP[nutrient])}+`;
      const stays = year > MAPPED.last ? `, as in ${String(MAPPED.last)}` : '';
      unit.textContent = `kg a year on each hectare of fields${stays}`;
    },
  };
}
