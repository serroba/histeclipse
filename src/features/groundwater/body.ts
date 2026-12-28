/**
 * Groundwater (#2081), the feature's body: where the water under the ground has dropped or risen,
 * by aquifer since 2000, or by square of wells in the year shown. The file is Histeclipse Earth's.
 */

import { loadGroundwater, type Groundwater } from '../../data/groundwater';
import { loadOnce } from '../../state/loadOnce';
import { GROUNDWATER_DEFAULTS } from '../../state/slices/groundwater';
import type { ViewState } from '../../state/viewState';
import { travelPace, type FeatureContext, type FeatureInstance } from '../feature';
import { groundwaterHere, type GroundwaterNeeds } from './here';
import { groundwaterKey } from './key';
import { groundwaterLayer } from './paint';
import { groundwaterBrief, placeWords, yearShown } from './said';

export function mountGroundwater(context: FeatureContext<GroundwaterNeeds>): FeatureInstance {
  const load = loadOnce<Groundwater>({
    fetch: () => loadGroundwater(context.fetchJson),
    what: 'the groundwater',
    context,
  });
  const key = groundwaterKey(context);
  const painted = context.globe.addLayer(groundwaterLayer);
  const pace = travelPace(() => {
    context.refresh();
  });
  let on = false;
  let year = 0;
  let view = GROUNDWATER_DEFAULTS.groundwater;
  const told = () => {
    const water = load.value();
    return on && water !== null ? groundwaterBrief(water, view, year) : null;
  };
  return {
    show(state: ViewState) {
      on = groundwaterHere(state);
      year = state.time.date.year;
      view = state.groundwater;
      context.evenLight.setEvenLight(on, 'groundwater');
      key.show(on ? view : null, year);
      if (on) load.want();
      if (on && !pace.due(context.timeline.travelling())) return;
      const water = on ? load.value() : null;
      const shown = water === null ? undefined : yearShown(water, view, year);
      painted.update(water === null || shown === undefined ? null : { water, year: shown });
    },
    said: () => told()?.full ?? null,
    brief: told,
    here: ({ location }) => {
      const water = load.value();
      if (!on || location === null || water === null) return null;
      const text = placeWords(water, view, year, location);
      return text === null ? null : { title: 'Groundwater', text, why: 'groundwater' };
    },
    load: () => load.report(on),
  };
}
