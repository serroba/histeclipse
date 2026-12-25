/**
 * Ice and snow, the feature's body (#529): loaded the first time the layer is on. Its five files
 * load together, then the panel shows each year as the years move.
 */

import { loadIceRecords, type IceRecords } from '../../data/iceRecords';
import type { Borehole, IcePlaces } from '../../data/icePlaces';
import { loadOnce } from '../../state/loadOnce';
import type { FeatureContext, FeatureInstance } from '../feature';
import { iceView } from './chartModel';
import { frozenHere, type FrozenNeeds } from './here';
import { frozenPanel } from './panel';
import { boreholeCard, glacierCard } from './placeCards';
import { placeKey } from './placeKey';
import { icePlacesLayer } from './placesLayer';

export function mountFrozen(context: FeatureContext<FrozenNeeds>): FeatureInstance {
  const panel = context.globe.addLayer(frozenPanel);
  const marks = context.globe.addLayer(icePlacesLayer);
  const load = loadOnce<IceRecords & { readonly places: IcePlaces }>({
    fetch: () => loadIceRecords(context.base, context.fetchJson),
    what: 'the records of ice and snow',
    context,
  });
  let on = false;
  let said: string | null = null;
  // What was last shown, so the moments of one year cost nothing.
  let shownFor = '';
  let shownYear = 0;
  function showBorehole(places: IcePlaces, site: Borehole): void {
    context.cards.show(
      boreholeCard(places, site, (other) => {
        showBorehole(places, other);
      }),
    );
  }
  return {
    show(state) {
      on = frozenHere(state);
      const { year } = state.time.date;
      const key = `${String(on)}:${load.status()}:${String(year)}`;
      if (key === shownFor) return;
      shownFor = key;
      if (!on) {
        said = null;
        panel.update(null);
        marks.update(null);
        return;
      }
      load.want();
      const records = load.value();
      if (records === null) {
        said =
          load.status() === 'failed'
            ? 'Could not load the records of ice and snow.'
            : 'Loading the records of ice and snow…';
        return;
      }
      const view = iceView(records, year);
      said = view.text;
      panel.update({ ...view, places: placeKey(records.places, year) });
      marks.update({ places: records.places, year });
      shownYear = year;
    },
    pick(id) {
      const places = load.value()?.places;
      if (places === undefined) return;
      const glacier = places.glaciers.find(({ region }) => id === `glacier-${region.id}`);
      const site = places.boreholes.find((each) => id === `borehole-${each.id}`);
      if (glacier !== undefined) context.cards.show(glacierCard(places, glacier, shownYear));
      else if (site !== undefined) showBorehole(places, site);
    },
    said: () => said,
    load: () => load.report(on),
  };
}
