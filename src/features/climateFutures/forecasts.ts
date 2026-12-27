/** What Climate futures says at the bar's year (#2182): the evidence on the path, or in a
 * measured year the way on to the years ahead.
 */

import { FIRST_AHEAD } from '../../state/yearsAhead';
import { LAST_YEAR } from '../../time/present';
import { astronomicalYear, formatYear } from '../../time/year';
import { element } from '../../ui/dom';
import { latestLevel } from '../../data/warmingCrossings';
import type { ClimateView } from './panel';
import { damageCosts } from './damageCosts';
import { heatWork } from './heatWork';
import { overshoot } from './overshoot';
import { placePlan } from './placePlan';
import { namesUnder, planGroup } from './planGroup';
import type { Change, ClimateShown } from './shown';
import type { ThamesAsks } from './thamesGlobe';
import { thamesPlan } from './thamesPlan';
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

/** What the rows that draw on the globe ask of it. */
export interface RowAsks {
  readonly thames: ThamesAsks;
  /** Heat and work was opened or shut. */
  readonly heat: (open: boolean) => void;
}

/** What heat does to work, at the place and across the world (#2060). */
function heatAndWork(opened: RowAsks['heat']) {
  const story = heatWork();
  const group = planGroup<[ClimateView]>('Heat and work', [
    {
      root: story.root,
      update: ({ selection, index, heatWork: file, point, picked }) => {
        const { year, scenario } = selection;
        const passed = index === null ? null : latestLevel(index, scenario, year);
        story.update({ file, year, passed, point, picked });
      },
    },
  ]);
  group.root.addEventListener('toggle', () => {
    opened(group.root.open);
  });
  return group;
}

/** One place that has planned for it, wherever the pin is (#2060). */
function oneCity(change: Change, thames: ThamesAsks) {
  const plan = thamesPlan((year) => {
    change({ year });
  }, thames.go);
  const group = planGroup<[ClimateView]>('One city’s plan · London', [
    {
      root: plan.root,
      update: ({ selection, fields: { sea, seaFailed }, thames: file, picked, point }) => {
        const { year, scenario, compare } = selection;
        const paths = compare ? [scenario, compare] : [scenario];
        const where = { file, pin: picked ? point : null };
        plan.update({ year, paths, sea, seaFailed, where });
      },
    },
  ]);
  group.root.addEventListener('toggle', () => {
    thames.opened(group.root.open);
  });
  return group;
}

/** Why no figure is put on the harm, and what to ask of one (#2060). */
function whatItCosts() {
  const story = damageCosts();
  return planGroup<[ClimateView]>('What could it cost?', [
    {
      root: story.root,
      update: ({ selection }) => {
        story.update(selection.year);
      },
    },
  ]);
}

/** The stories told beside the place's own evidence, each in its own row. */
function stories(change: Change, asks: RowAsks) {
  return {
    work: heatAndWork(asks.heat),
    city: oneCity(change, asks.thames),
    cost: whatItCosts(),
    beyond: beyondTheBar(),
  };
}

/** The place's rows, and what they ask for: each a change to what is shown now. */
function thePlace(change: Change, clearPlace: () => void, shown: () => ClimateShown | null) {
  return placePlan(
    (variable) => {
      change({ variable });
    },
    clearPlace,
    (year) => {
      change({ year });
    },
    () => {
      const now = shown();
      if (now?.compare) change({ scenario: now.compare, compare: now.scenario });
    },
    () => {
      change({ scenario: 'SSP1-2.6', compare: 'SSP5-8.5' });
    },
    // A path with no estimate gives way to one that has (#2393), whichever of the two it is.
    (from, to) => {
      change(shown()?.compare === from ? { compare: to } : { scenario: to });
    },
  );
}

/** The panel's pages of the bar's year and of when each level is passed. */
export function forecasts(
  change: Change,
  clearPlace: () => void,
  asks: RowAsks,
): { readonly nodes: readonly HTMLElement[]; update(view: ClimateView): void } {
  let current: ClimateShown | null = null;
  const place = thePlace(change, clearPlace, () => current);
  const clock = timeline(change);
  const world = planGroup<Parameters<typeof clock.update>>('The world’s warming and emissions', [
    {
      root: clock.world,
      update: (...given) => {
        clock.update(...given);
      },
    },
  ]);
  const { work, city, cost, beyond } = stories(change, asks);
  const parts = [clock.paths, place.root, work.root, city.root, cost.root, world.root, beyond.root];
  const evidence = element('div', { class: 'climate-timeline' }, ...parts);
  namesUnder(evidence, clock.paths);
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
        work.update(view);
        city.update(view);
        cost.update(view);
        beyond.update(view);
        clock.pick(index, selection);
        world.update(index, selection, view.pathways, view.emissionsFailed, view.warming);
      }
    },
  };
}

/** What is said of a year no path covers, and the year the button goes on to. */
function outsideWords(year: number): { readonly said: string; readonly to: number } {
  if (year > LAST_YEAR) {
    return {
      said: `The paths end in ${String(LAST_YEAR)}, so there is no map or estimate here for ${formatYear(astronomicalYear(year))}. Go back to their last year to see how they end.`,
      to: LAST_YEAR,
    };
  }
  return {
    said: `${formatYear(astronomicalYear(year))} is behind us, and the paths begin after today. Drag or play the bar past it, or go straight there. Temperature, in Layers, shows what was measured.`,
    to: FIRST_AHEAD,
  };
}

/** In a measured year, or past the paths' end (#2061): why nothing is shown, and the way on. */
export function outsideNotice(change: Change): {
  readonly root: HTMLElement;
  update(year: number | null): void;
} {
  const said = element('p');
  const go = element('button', { type: 'button', class: 'climate-pick' });
  let to = FIRST_AHEAD;
  go.addEventListener('click', () => {
    change({ year: to });
  });
  const root = element('div', { class: 'climate-past', hidden: '' }, said, go);
  return {
    root,
    update(year: number | null) {
      root.hidden = year === null;
      if (year === null) return;
      const words = outsideWords(year);
      to = words.to;
      said.textContent = words.said;
      go.textContent = `Go to ${String(to)}`;
    },
  };
}
