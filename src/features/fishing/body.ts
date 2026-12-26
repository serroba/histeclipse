/**
 * Fishing (#2081), the feature's body: the wild fish landed from each part of the sea in the year
 * shown, painted on it. The file is the site's own.
 */

import { loadFishing, type Fishing } from '../../data/fishing';
import { loadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { travelPace, type FeatureContext, type FeatureInstance } from '../feature';
import { fishingHere, type FishingNeeds } from './here';
import { fishingKey } from './key';
import { fishingLayer } from './paint';
import { fishingBrief, placeWords, yearDrawn } from './said';

export function mountFishing(context: FeatureContext<FishingNeeds>): FeatureInstance {
  const load = loadOnce<Fishing>({
    fetch: () => loadFishing(context.base, context.fetchJson),
    what: 'the fish landed from each sea',
    context,
  });
  const key = fishingKey(context);
  const painted = context.globe.addLayer(fishingLayer);
  const pace = travelPace(() => {
    context.refresh();
  });
  let on = false;
  let year = 0;
  const told = () => {
    const fishing = load.value();
    return on && fishing !== null ? fishingBrief(fishing, year) : null;
  };
  return {
    show(state: ViewState) {
      on = fishingHere(state);
      year = state.time.date.year;
      context.evenLight.setEvenLight(on, 'fishing');
      key.show(on ? year : null);
      if (on) load.want();
      if (on && !pace.due(context.timeline.travelling())) return;
      const fishing = on ? load.value() : null;
      const drawn = fishing === null ? null : yearDrawn(fishing, year);
      painted.update(fishing === null || drawn === null ? null : { fishing, year: drawn });
    },
    said: () => told()?.full ?? null,
    brief: told,
    here: ({ location }) => {
      const fishing = load.value();
      if (!on || location === null || fishing === null) return null;
      const text = placeWords(fishing, year, location);
      return text === null ? null : { title: 'Fishing', text, why: 'fishing' };
    },
    load: () => load.report(on),
  };
}
