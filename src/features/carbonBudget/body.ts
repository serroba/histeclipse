/**
 * The carbon budget, the feature's body (#535): loaded the first time the layer is on, then the
 * panel shows each year as the years move, and the globe each country's part.
 */

import { loadCarbonBudget, type BudgetYear } from '../../data/carbonBudget';
import { loadEmissionPathways, type EmissionPathways } from '../../data/emissionPathways';
import { loadOnce, reportAll } from '../../state/loadOnce';
import { CARBON_DEFAULTS } from '../../state/slices/carbon';
import type { FeatureContext, FeatureInstance } from '../feature';
import { budgetView } from './budgetModel';
import { glassView } from './glassModel';
import { carbonBudgetHere, type CarbonBudgetNeeds } from './here';
import { mountNations } from './nations';
import { budgetPanel } from './panel';

export function mountCarbonBudget(context: FeatureContext<CarbonBudgetNeeds>): FeatureInstance {
  const panel = context.globe.addLayer(
    budgetPanel((carbonBy) => {
      context.change((state) => ({ ...state, carbonBy }));
    }),
  );
  const nations = mountNations(context);
  const load = loadOnce<readonly BudgetYear[]>({
    fetch: () =>
      loadCarbonBudget(`${context.base}data/carbon-budget/global.json`, context.fetchJson),
    what: 'the carbon budget',
    context,
  });
  const paths = loadOnce<EmissionPathways>({
    fetch: () =>
      loadEmissionPathways(`${context.base}data/emission-pathways.json`, context.fetchJson),
    what: 'the paths ahead',
    context,
  });
  let on = false;
  let measure = CARBON_DEFAULTS.carbonBy;
  let tapped: string | null = null;
  let said: string | null = null;
  // What was last shown, so the moments of one year cost nothing.
  let shownFor = '';
  return {
    show(state) {
      on = carbonBudgetHere(state);
      const { year } = state.time.date;
      measure = state.carbonBy;
      const place = state.location;
      const at = place === null ? '' : `${String(place.latitude)},${String(place.longitude)}`;
      const key = [
        on,
        load.status(),
        paths.status(),
        nations.status(measure),
        year,
        measure,
        at,
      ].join(':');
      if (key === shownFor) return;
      shownFor = key;
      if (!on) {
        said = null;
        tapped = null;
        nations.show(null);
        panel.update(null);
        return;
      }
      load.want();
      paths.want();
      const countries = nations.show(state);
      tapped = countries?.tapped ?? null;
      const years = load.value();
      if (years === null) {
        said =
          load.status() === 'failed'
            ? 'Could not load the carbon budget.'
            : 'Loading the carbon budget…';
        return;
      }
      const budget = budgetView(years, year);
      const ahead = paths.value();
      const glass = ahead === null ? null : glassView(years, ahead, year);
      said = glass?.text ?? budget.text;
      panel.update({
        budget,
        glass,
        measure,
        nations: countries?.nations ?? '',
        tapped,
      });
    },
    said: () => said,
    here: () =>
      tapped === null ? null : { title: 'Carbon budget', text: tapped, why: 'carbonBudget' },
    load: () => reportAll(on, [load, paths]) ?? nations.load(on, measure),
  };
}
