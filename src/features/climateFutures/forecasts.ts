/** What Climate futures says at the bar's year (#2182): the evidence on the path, or in a
 * measured year the way on to the years ahead.
 */

import { FIRST_AHEAD } from '../../state/yearsAhead';
import { astronomicalYear, formatYear } from '../../time/year';
import { element } from '../../ui/dom';
import { latestLevel } from '../../data/warmingCrossings';
import type { ClimateView } from './panel';
import { overshoot } from './overshoot';
import { placePlan } from './placePlan';
import { planGroup } from './planGroup';
import type { Change, ClimateShown } from './shown';
import { timeline } from './timeline';
import { timing } from './timing';

/** The one story that runs past the bar's end (#2061). */
function beyondTheBar() {
  const story = overshoot();
  return planGroup<[ClimateView]>('Too warm, then back · to 2300', [
    {
      root: story.root,
      update: (view) => {
        story.update(view.overshoot);
      },
    },
  ]);
}

/** The panel's pages of the bar's year and of when each level is passed. */
export function forecasts(
  change: Change,
  clearPlace: () => void,
): { readonly nodes: readonly HTMLElement[]; update(view: ClimateView): void } {
  let current: ClimateShown | null = null;
  const place = placePlan(
    (variable) => {
      change({ variable });
    },
    clearPlace,
    (year) => {
      change({ year });
    },
    () => {
      if (current?.compare) change({ scenario: current.compare, compare: current.scenario });
    },
    () => {
      change({ scenario: 'SSP1-2.6', compare: 'SSP5-8.5' });
    },
  );
  const clock = timeline(change);
  const world = planGroup<Parameters<typeof clock.update>>('The world’s warming and emissions', [
    {
      root: clock.world,
      update: (...given) => {
        clock.update(...given);
      },
    },
  ]);
  const beyond = beyondTheBar();
  const evidence = element(
    'div',
    { class: 'climate-timeline' },
    clock.paths,
    place.root,
    world.root,
    beyond.root,
  );
  const paths = timing((scenario) => {
    if (current?.compare === scenario) change({ scenario, compare: current.scenario });
    else change({ scenario });
  });
  const missing = element('p');
  return {
    nodes: [evidence, paths.root, missing],
    update(view: ClimateView) {
      const { selection, index } = view;
      current = selection;
      const { page, scenario, level, compare, year } = selection;
      paths.root.hidden = page !== 'when' || !index;
      evidence.hidden = page !== 'timeline' || !index;
      missing.hidden = !!index || (page !== 'timeline' && page !== 'when');
      if (!index) {
        missing.textContent = view.failed
          ? 'Could not load the crossing periods.'
          : 'Loading crossing periods…';
        return;
      }
      if (page === 'when') paths.update(index, level, scenario);
      if (page === 'timeline') {
        const first = {
          ...view,
          year,
          scenario,
          level: latestLevel(index, scenario, year),
          variable: selection.variable,
        };
        place.update(
          first,
          compare
            ? { ...first, scenario: compare, level: latestLevel(index, compare, year) }
            : null,
        );
        beyond.update(view);
        clock.pick(index, selection);
        world.update(index, selection, view.pathways, view.emissionsFailed, view.warming);
      }
    },
  };
}

/** In a measured year there is no path to show: what the globe has, and the way on. */
export function pastNotice(change: Change): {
  readonly root: HTMLElement;
  update(year: number | null): void;
} {
  const said = element('p');
  const go = element(
    'button',
    { type: 'button', class: 'climate-pick' },
    `Go to ${String(FIRST_AHEAD)}`,
  );
  go.addEventListener('click', () => {
    change({ year: FIRST_AHEAD });
  });
  const root = element('div', { class: 'climate-past', hidden: '' }, said, go);
  return {
    root,
    update(year: number | null) {
      root.hidden = year === null;
      if (year !== null)
        said.textContent = `${formatYear(astronomicalYear(year))} is behind us: the globe shows what was measured, where there is a record. The paths begin after today. Drag or play the bar past it, or go straight there.`;
    },
  };
}
