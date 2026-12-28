/**
 * Farmland's key (#503), in a line over the years' track: cropland and grazing land together or
 * one of them alone, with the way to the others, and how much of the land each colour stands for.
 */

import { FARMLAND_VIEWS, type FarmlandView } from '../../data/farmlandViews';
import { element } from '../../ui/dom';
import type { FeatureContext } from '../feature';
import { useStops } from './colours';
import './key.css';

const NAMES: Readonly<Record<FarmlandView, string>> = {
  both: 'Both',
  cropland: 'Crops',
  grazing: 'Grazing',
};
const USES = ['cropland', 'grazing'] as const;
/** The figures under a bar, evenly along the square root of the share. */
const TICKS = ['0%', '25%', '100%'];

export interface KeyShown {
  readonly view: FarmlandView;
  /** What else to say: whose map it is. */
  readonly note: string | null;
}

export interface FarmlandKey {
  show(shown: KeyShown | null): void;
}

/** A bar for each use, with its name where both are shown. */
function bars() {
  return USES.map((use) => {
    const bar = element('span', { class: 'farmland-scale', 'aria-hidden': 'true' });
    bar.style.background = `linear-gradient(to right, ${useStops[use].join(', ')})`;
    const ticks = element(
      'span',
      { class: 'farmland-ticks' },
      ...TICKS.map((tick) => element('span', {}, tick)),
    );
    const name = element('span', { class: 'farmland-use' }, NAMES[use]);
    return [use, element('span', { class: 'farmland-ramp' }, name, bar, ticks), name] as const;
  });
}

export function farmlandKey(context: FeatureContext<'overPage'>): FarmlandKey {
  const buttons = FARMLAND_VIEWS.map((view) => {
    const button = element('button', { type: 'button', 'aria-pressed': 'false' }, NAMES[view]);
    button.addEventListener('click', () => {
      context.change((state) => ({ ...state, farmland: view }));
    });
    return [view, button] as const;
  });
  const ramps = bars();
  const says = element('span', {});
  // The ways of life's key's class with its own, so the bar folds and hides them together.
  const root = element(
    'div',
    {
      class: 'ways-legend farmland-key',
      role: 'group',
      'aria-label': 'Farmland',
      'data-testid': 'farmland-key',
      hidden: '',
    },
    element('span', { class: 'farmland-picks' }, ...buttons.map(([, button]) => button)),
    element('span', { class: 'farmland-ramps' }, ...ramps.map(([, ramp]) => ramp)),
    says,
  );
  context.overPage.add(root, 'years');
  return {
    show(shown) {
      root.hidden = shown === null;
      if (shown === null) return;
      const { view, note } = shown;
      for (const [each, button] of buttons)
        button.setAttribute('aria-pressed', String(each === view));
      for (const [use, ramp, name] of ramps) {
        ramp.hidden = view !== 'both' && view !== use;
        name.hidden = view !== 'both';
      }
      says.textContent = `of the land${note === null ? '' : ` (${note})`}`;
    },
  };
}
