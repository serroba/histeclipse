/**
 * The carbon budget, the feature's body (#535): loaded the first time the layer is on, then the
 * panel shows each year as the years move.
 */

import { loadCarbonBudget, type BudgetYear } from '../../data/carbonBudget';
import { loadOnce } from '../../state/loadOnce';
import type { FeatureContext, FeatureInstance } from '../feature';
import { budgetView } from './budgetModel';
import { carbonBudgetHere } from './here';
import { budgetPanel } from './panel';

export function mountCarbonBudget(context: FeatureContext): FeatureInstance {
  const panel = context.globe.addLayer(budgetPanel);
  const load = loadOnce<readonly BudgetYear[]>({
    fetch: () =>
      loadCarbonBudget(`${context.base}data/carbon-budget/global.json`, context.fetchJson),
    what: 'the carbon budget',
    context,
  });
  let on = false;
  let said: string | null = null;
  // What was last shown, so the moments of one year cost nothing.
  let shownFor = '';
  return {
    show(state) {
      on = carbonBudgetHere(state);
      const { year } = state.time.date;
      const key = `${String(on)}:${load.status()}:${String(year)}`;
      if (key === shownFor) return;
      shownFor = key;
      if (!on) {
        said = null;
        panel.update(null);
        return;
      }
      load.want();
      const years = load.value();
      if (years === null) {
        said =
          load.status() === 'failed'
            ? 'Could not load the carbon budget.'
            : 'Loading the carbon budget…';
        return;
      }
      const view = budgetView(years, year);
      said = view.text;
      panel.update(view);
    },
    said: () => said,
    load: () => load.report(on),
  };
}
