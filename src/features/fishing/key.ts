/** Fishing's key (#2081), in a line over the years' track: how much each colour stands for. */

import { element } from '../../ui/dom';
import type { FeatureContext } from '../feature';
import { scaleColour, TOP } from './colours';
import { RECORD } from './said';
import './key.css';

/** Where the scale's colours are read off for its bar. */
const ALONG = [0, 0.25, 0.5, 0.75, 1];

export interface FishingKey {
  /** Show it for the year shown; null hides it. */
  show(year: number | null): void;
}

export function fishingKey(context: Pick<FeatureContext<'overPage'>, 'overPage'>): FishingKey {
  const bar = element('span', { class: 'fishing-scale', 'aria-hidden': 'true' });
  const colours = ALONG.map(
    (at) =>
      `rgb(${scaleColour(at)
        .slice(0, 3)
        .map((part) => String(Math.round(part)))
        .join(' ')})`,
  );
  bar.style.background = `linear-gradient(to right, ${colours.join(', ')})`;
  const unit = element('span', {});
  // Colours follow the catch's square root: half way along is a quarter of the top.
  const ticks = ['0', String(TOP / 4), `${TOP.toLocaleString('en')}+`];
  // The ways of life's key's class with its own, so the bar folds and hides them together.
  const root = element(
    'div',
    {
      class: 'ways-legend fishing-key',
      role: 'group',
      'aria-label': 'Fishing',
      'data-testid': 'fishing-key',
      hidden: '',
    },
    element(
      'span',
      { class: 'fishing-ramp' },
      bar,
      element('span', { class: 'fishing-ticks' }, ...ticks.map((at) => element('span', {}, at))),
    ),
    unit,
  );
  context.overPage.add(root, 'years');
  return {
    show(year) {
      root.hidden = year === null;
      if (year === null) return;
      const stays = year > RECORD.last ? `, as in ${String(RECORD.last)}` : '';
      unit.textContent = `kg of fish a year from each km² of sea${stays}`;
    },
  };
}
