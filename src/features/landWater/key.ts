/**
 * Land water's key (#506), in a line over the years' track: the change since 2003 or the water
 * year by year, with the way to the other, and what the colours stand for.
 */

import { LAND_WATER_VIEWS, type LandWaterView } from '../../data/landWaterViews';
import { element } from '../../ui/dom';
import type { FeatureContext } from '../feature';
import { BOUNDS, scaleColours } from './colours';
import { AGAINST } from './said';
import './key.css';

const NAMES: Readonly<Record<LandWaterView, string>> = {
  trend: 'Since 2003',
  years: 'Year by year',
};
const SAYS: Readonly<Record<LandWaterView, string>> = {
  trend: 'cm of water a year; dark where not clear',
  years: `cm of water, against ${AGAINST}`,
};
/** Where the scale's colours are read off for its bar. */
const ALONG = [-1, -0.75, -0.5, -0.25, -0.1, 0, 0.1, 0.25, 0.5, 0.75, 1];

export interface KeyShown {
  /** The way picked. */
  readonly picked: LandWaterView;
  /** The way drawn: the change since 2003 where the year's map is out of reach. */
  readonly drawn: LandWaterView;
  /** What else to say: whose map it is, or why there is none. */
  readonly note: string | null;
}

export interface LandWaterKey {
  show(shown: KeyShown | null): void;
}

export function landWaterKey(context: FeatureContext<'overPage'>): LandWaterKey {
  const buttons = LAND_WATER_VIEWS.map((view) => {
    const button = element('button', { type: 'button', 'aria-pressed': 'false' }, NAMES[view]);
    button.addEventListener('click', () => {
      context.change((state) => ({ ...state, landWater: view }));
    });
    return [view, button] as const;
  });
  const bar = element('span', { class: 'land-water-scale', 'aria-hidden': 'true' });
  const stops = scaleColours(ALONG).map(
    (colour, at) => `${colour} ${String(((ALONG[at] ?? 0) + 1) * 50)}%`,
  );
  bar.style.background = `linear-gradient(to right, ${stops.join(', ')})`;
  const ticks = element('span', { class: 'land-water-ticks' });
  const says = element('span', {});
  // The ways of life's key's class with its own, so the bar folds and hides them together.
  const root = element(
    'div',
    {
      class: 'ways-legend land-water-key',
      role: 'group',
      'aria-label': 'Land water',
      'data-testid': 'land-water-key',
      hidden: '',
    },
    element('span', { class: 'land-water-picks' }, ...buttons.map(([, button]) => button)),
    element('span', { class: 'land-water-ramp' }, bar, ticks),
    says,
  );
  context.overPage.add(root, 'years');
  return {
    show(shown) {
      root.hidden = shown === null;
      if (shown === null) return;
      const { picked, drawn, note } = shown;
      for (const [each, button] of buttons)
        button.setAttribute('aria-pressed', String(each === picked));
      const bound = String(BOUNDS[drawn]);
      ticks.replaceChildren(
        ...[`−${bound}`, '0', `+${bound}`].map((tick) => element('span', {}, tick)),
      );
      says.textContent = `${SAYS[drawn]}${note === null ? '' : ` (${note})`}`;
    },
  };
}
