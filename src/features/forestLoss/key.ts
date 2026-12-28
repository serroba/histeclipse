/**
 * Forest loss's key (#503), in a line over the years' track: how much has been lost since 2000,
 * what cleared it or the loss year by year, with the way to the others, and what the colours
 * stand for.
 */

import type { Cause } from '../../data/forestLoss';
import { FOREST_VIEWS, type ForestView } from '../../data/forestLossViews';
import { element } from '../../ui/dom';
import type { FeatureContext } from '../feature';
import { causeSwatches, lossStops, MOST } from './colours';
import './key.css';

const NAMES: Readonly<Record<ForestView, string>> = {
  lost: 'Since 2000',
  cause: 'Causes',
  years: 'Year by year',
};
const CALLED: Readonly<Record<Cause, string>> = {
  farming: 'farming',
  shifting: 'shifting farming',
  logging: 'logging',
  wildfire: 'wildfire',
  mining: 'mining, energy',
  building: 'towns, roads',
  other: 'storms, other',
};

export interface KeyShown {
  /** The way picked. */
  readonly picked: ForestView;
  /** The way drawn: the loss since 2000 where the year's map is out of reach. */
  readonly drawn: ForestView;
  /** What else to say: whose map it is. */
  readonly note: string | null;
}

export interface ForestKey {
  show(shown: KeyShown | null): void;
}

/** The figures under the bar: none lost, half of the last colour's, and that and beyond. */
function ticksOf(view: keyof typeof MOST): readonly string[] {
  const most = MOST[view] * 100;
  return ['0%', `${String(most / 2)}%`, `${String(most)}%+`];
}

/** What the colours stand for: a bar of the share lost, or a swatch for each cause. */
function colourKey() {
  const ticks = element('span', { class: 'forest-ticks' });
  const bar = element('span', { class: 'forest-scale', 'aria-hidden': 'true' });
  bar.style.background = `linear-gradient(to right, ${lossStops.join(', ')})`;
  const ramp = element('span', { class: 'forest-ramp' }, bar, ticks);
  const causes = element(
    'span',
    { class: 'forest-causes' },
    ...causeSwatches.map(([cause, colour]) => {
      const swatch = element('i', { 'aria-hidden': 'true' });
      swatch.style.background = colour;
      return element('span', {}, swatch, CALLED[cause]);
    }),
  );
  return {
    parts: [ramp, causes],
    show(view: ForestView) {
      ramp.hidden = view === 'cause';
      causes.hidden = view !== 'cause';
      if (view !== 'cause')
        ticks.replaceChildren(...ticksOf(view).map((tick) => element('span', {}, tick)));
    },
  };
}

export function forestKey(context: FeatureContext<'overPage'>): ForestKey {
  const buttons = FOREST_VIEWS.map((view) => {
    const button = element('button', { type: 'button', 'aria-pressed': 'false' }, NAMES[view]);
    button.addEventListener('click', () => {
      context.change((state) => ({ ...state, forest: view }));
    });
    return [view, button] as const;
  });
  const colours = colourKey();
  const says = element('span', {});
  // The ways of life's key's class with its own, so the bar folds and hides them together.
  const root = element(
    'div',
    {
      class: 'ways-legend forest-key',
      role: 'group',
      'aria-label': 'Forest loss',
      'data-testid': 'forest-key',
      hidden: '',
    },
    element('span', { class: 'forest-picks' }, ...buttons.map(([, button]) => button)),
    ...colours.parts,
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
      colours.show(drawn);
      const of = drawn === 'cause' ? null : 'of the forest of 2000 lost';
      const said = [of, note === null ? null : `(${note})`].filter((each) => each !== null);
      says.textContent = said.join(' ');
      says.hidden = said.length === 0;
    },
  };
}
