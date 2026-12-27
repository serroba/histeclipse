/**
 * Haze and dust's key (#507), in a line over the years' track: the average, the change since 2003
 * or the haze year by year, with the way to the others, and what the colours stand for.
 */

import { HAZE_VIEWS, type HazeView } from '../../data/hazeViews';
import { element } from '../../ui/dom';
import type { FeatureContext } from '../feature';
import { ENDS, scaleStops } from './colours';
import './key.css';

const NAMES: Readonly<Record<HazeView, string>> = {
  average: 'Average',
  change: 'Since 2003',
  years: 'Year by year',
};
const DEPTH = 'optical depth: 0 is clear air';
const SAYS: Readonly<Record<HazeView, string>> = {
  average: DEPTH,
  change: 'clearer or hazier in ten years; dark where not clear',
  years: DEPTH,
};

export interface KeyShown {
  /** The way picked. */
  readonly picked: HazeView;
  /** The way drawn: the average where the year's map is out of reach. */
  readonly drawn: HazeView;
  /** What else to say: whose map it is. */
  readonly note: string | null;
}

export interface HazeKey {
  show(shown: KeyShown | null): void;
}

/** The figures under the bar: its two ends and its middle. */
function ticksOf(view: HazeView): readonly string[] {
  const [from, to] = ENDS[view];
  if (view === 'change') return [`−${String(-from)}`, '0', `+${String(to)}`];
  return [String(from), String((from + to) / 2), `${String(to)}+`];
}

export function hazeKey(context: FeatureContext<'overPage'>): HazeKey {
  const buttons = HAZE_VIEWS.map((view) => {
    const button = element('button', { type: 'button', 'aria-pressed': 'false' }, NAMES[view]);
    button.addEventListener('click', () => {
      context.change((state) => ({ ...state, haze: view }));
    });
    return [view, button] as const;
  });
  const bar = element('span', { class: 'haze-scale', 'aria-hidden': 'true' });
  const ticks = element('span', { class: 'haze-ticks' });
  const says = element('span', {});
  // The ways of life's key's class with its own, so the bar folds and hides them together.
  const root = element(
    'div',
    {
      class: 'ways-legend haze-key',
      role: 'group',
      'aria-label': 'Haze and dust',
      'data-testid': 'haze-key',
      hidden: '',
    },
    element('span', { class: 'haze-picks' }, ...buttons.map(([, button]) => button)),
    element('span', { class: 'haze-ramp' }, bar, ticks),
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
      bar.style.background = `linear-gradient(to right, ${scaleStops(drawn).join(', ')})`;
      ticks.replaceChildren(...ticksOf(drawn).map((tick) => element('span', {}, tick)));
      says.textContent = `${SAYS[drawn]}${note === null ? '' : ` (${note})`}`;
    },
  };
}
