/**
 * Groundwater's key (#2081), in a line over the years' track: the trends since 2000 or the water
 * year by year, with the way to the other, and what each of the five colours stands for.
 */

import { GROUNDWATER_VIEWS, type GroundwaterView } from '../../data/groundwaterViews';
import { element } from '../../ui/dom';
import type { FeatureContext } from '../feature';
import type { GroundwaterNeeds } from './here';
import { COLOURS, RECORD, STEPS } from './steps';
import './key.css';

const NAMES: Readonly<Record<GroundwaterView, string>> = {
  trend: `Since ${String(RECORD.against)}`,
  years: 'Year by year',
};
/** What the first and the last colour stand for. */
const ENDS: Readonly<Record<GroundwaterView, readonly [string, string]>> = {
  trend: ['rises', 'drops'],
  years: ['higher', 'lower'],
};

/** What the numbers count, in the year shown. */
function unitOf(view: GroundwaterView, year: number): string {
  const { against, last } = RECORD;
  if (view === 'trend')
    return year < against
      ? `trends start in ${String(against)}`
      : 'metres a year; paler from under 5 wells';
  return `metres, against ${String(against)}${year > last ? `, as in ${String(last)}` : ''}`;
}

export interface GroundwaterKey {
  /** The view drawn in the year shown; null hides the key. */
  show(view: GroundwaterView | null, year: number): void;
}

export function groundwaterKey(
  context: Pick<FeatureContext<GroundwaterNeeds>, 'change' | 'overPage'>,
): GroundwaterKey {
  const buttons = GROUNDWATER_VIEWS.map((view) => {
    const button = element('button', { type: 'button', 'aria-pressed': 'false' }, NAMES[view]);
    button.addEventListener('click', () => {
      context.change((state) => ({ ...state, groundwater: view }));
    });
    return [view, button] as const;
  });
  const swatches = COLOURS.map((colour) => {
    const swatch = element('span', {});
    swatch.style.background = colour;
    return swatch;
  });
  const ticks = COLOURS.slice(1).map(() => element('span', {}));
  const [from, to, unit] = [element('span', {}), element('span', {}), element('span', {})];
  // The ways of life's key's class with its own, so the bar folds and hides them together.
  const root = element(
    'div',
    {
      class: 'ways-legend groundwater-key',
      role: 'group',
      'aria-label': 'Groundwater',
      'data-testid': 'groundwater-key',
      hidden: '',
    },
    element('span', { class: 'groundwater-picks' }, ...buttons.map(([, button]) => button)),
    element(
      'span',
      { class: 'groundwater-ramp' },
      from,
      element(
        'span',
        {},
        element('span', { class: 'groundwater-scale', 'aria-hidden': 'true' }, ...swatches),
        element('span', { class: 'groundwater-ticks' }, ...ticks),
      ),
      to,
    ),
    unit,
  );
  context.overPage.add(root, 'years');
  return {
    show(view, year) {
      root.hidden = view === null;
      if (view === null) return;
      for (const [each, button] of buttons)
        button.setAttribute('aria-pressed', String(each === view));
      const [some, much] = STEPS[view];
      for (const [at, step] of [much, some, some, much].entries())
        ticks[at]?.replaceChildren(String(step));
      [from.textContent, to.textContent] = ENDS[view];
      unit.textContent = unitOf(view, year);
    },
  };
}
