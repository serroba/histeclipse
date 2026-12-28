/**
 * London's plan on the years' track (#2397): while the plan is followed on the estuary, its
 * dates are stops under the slider, each at its year, with the step's own marked. A tap on a
 * stop takes the bar to its year, as a drag there would, and the plan follows the year to its
 * step (`planFollows`). The last step is past the bar's end: the end of the track says that it
 * follows, and goes to the bar's last year, which stands for it.
 *
 * While they show, the stops take the place of the ages' bands in the track they are in.
 */

import { barYearOf } from '../../state/londonPlan';
import { LONDON_YEARS } from '../../state/slices/climate';
import type { ViewState } from '../../state/viewState';
import { LAST_YEAR } from '../../time/present';
import { element } from '../../ui/dom';
import './planStops.css';

export interface PlanStopsView {
  /** The step followed, from 0. */
  readonly step: number;
  /** The years the track shows. */
  readonly first: number;
  readonly last: number;
}

export interface PlanStops {
  readonly root: HTMLElement;
  render(view: PlanStopsView | null): void;
}

/** What the row shows for the view: the plan's stops while it is followed, over the years. */
export function stopsShown(
  state: Pick<ViewState, 'planStep' | 'mode' | 'ma'>,
  shown: { readonly first: number; readonly last: number },
): PlanStopsView | null {
  if (state.planStep === null || state.mode !== 'globe' || state.ma !== null) return null;
  return { step: state.planStep, first: shown.first, last: shown.last };
}

/** How a stop's year is written: whole, by its last two figures, or not at all. */
export type Written = 'whole' | 'short' | 'none';

/** The pixels between the nearest two stops from which every year has room whole, and short. */
const ROOM = { whole: 48, short: 24 };

/** The fewest years between two stops on the bar: ten, as the plan stands. */
export const NEAREST = Math.min(
  ...LONDON_YEARS.slice(1).map((_, index) => barYearOf(index + 1) - barYearOf(index)),
);

/**
 * How each stop's year is written, with `gap` pixels between the nearest two: whole where
 * there is room. With less, the step's own is whole and the others short, or left to their dots
 * on the narrowest tracks. The stop past the bar's end has no short form (2120 would read as
 * 2020): its arrow says that it follows, and whole it takes the room of the stop before it.
 */
export function written(gap: number, at: number): Written[] {
  const end = LONDON_YEARS.length - 1;
  return LONDON_YEARS.map((_, index) => {
    if (gap >= ROOM.whole || index === at) return 'whole';
    if (gap < ROOM.short || index === end || (at === end && index === end - 1)) return 'none';
    return 'short';
  });
}

function stop(index: number, onYear: (year: number) => void) {
  const year = LONDON_YEARS[index] ?? LAST_YEAR;
  const end = year > LAST_YEAR;
  const text = String(year);
  const label = element(
    'span',
    { class: 'plan-stop-year' },
    element('span', { class: 'plan-stop-century' }, text.slice(0, 2)),
    text.slice(2),
  );
  const says = `${text}: step ${String(index + 1)} of ${String(LONDON_YEARS.length)}`;
  const button = element(
    'button',
    {
      type: 'button',
      class: end ? 'plan-stop is-end' : 'plan-stop',
      title: end ? `${says}, after the bar’s end` : says,
    },
    label,
    ...(end ? [element('span', { 'aria-hidden': 'true' }, '›')] : []),
  );
  button.setAttribute('aria-label', button.title);
  button.addEventListener('click', () => {
    onYear(barYearOf(index));
  });
  return { button, year, end };
}

export function createPlanStops(
  /** Take the bar to a year. */
  onYear: (year: number) => void,
  /** The row's width in pixels; none while it is not laid out. */
  width: (row: HTMLElement) => number = (row) => row.clientWidth,
): PlanStops {
  const stops = LONDON_YEARS.map((_, index) => stop(index, onYear));
  const root = element(
    'div',
    {
      class: 'plan-stops',
      role: 'group',
      'aria-label': 'London’s plan: its dates',
      'data-testid': 'plan-stops',
      hidden: '',
    },
    ...stops.map(({ button }) => button),
  );
  let view: PlanStopsView | null = null;
  /** Write the years as the row's width leaves room for; again when the bar is resized. */
  function fit(): void {
    if (view === null) return;
    const wide = width(root);
    const gap = wide > 0 ? (wide * NEAREST) / (view.last - view.first) : Infinity;
    const kinds = written(gap, view.step);
    stops.forEach(({ button }, index) => {
      button.classList.toggle('is-short', kinds[index] === 'short');
      button.classList.toggle('is-bare', kinds[index] === 'none');
    });
  }
  new ResizeObserver(fit).observe(root);
  return {
    root,
    render(next) {
      view = next;
      root.hidden = next === null;
      // The ages' bands rest while the stops show (planStops.css): the bar is no taller.
      root.closest('.history-track')?.toggleAttribute('data-plan', next !== null);
      if (next === null) return;
      const { step, first, last } = next;
      stops.forEach(({ button, year, end }, index) => {
        // The stop past the bar's end is at the end of the track, while the track shows it.
        button.hidden = end ? last < LAST_YEAR : year < first || year > last;
        if (!end) button.style.left = `${String(((year - first) / (last - first)) * 100)}%`;
        if (index === step) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      });
      fit();
    },
  };
}
