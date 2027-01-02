/**
 * Ice and snow, the feature's body (#529): loaded the first time the layer is on. Its five files
 * load together, then the panel shows each year as the years move. A tap on a mark flies to it,
 * and it is told of in the corner of the view, in the figures of the year shown.
 */

import { loadIceRecords, type IceRecords } from '../../data/iceRecords';
import { boreholesIn, glacierYear, type Borehole, type IcePlaces } from '../../data/icePlaces';
import { loadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import { markerTeller, type Spot } from '../../ui/told/markers';
import { overEarth } from '../../ui/told/onEarth';
import type { FeatureContext, FeatureInstance } from '../feature';
import { iceView } from './chartModel';
import { frozenHere, type FrozenNeeds } from './here';
import { frozenPanel } from './panel';
import { boreholeCard, glacierCard } from './placeCards';
import { placeKey } from './placeKey';
import { icePlacesLayer } from './placesLayer';

const GLACIER = 'glacier-';
const BOREHOLE = 'borehole-';
/** How near a tap takes the camera, Earth radii from its centre: a whole region of glaciers, */
const REGION = 1.5;
/** or the ground round one borehole. */
const GROUND = 1.1;

/** What is marked in a year, and where. */
function marked(places: IcePlaces, year: number): Spot[] {
  const { glaciers, boreholes } = places;
  return [
    ...(glacierYear(places, year) === null ? [] : glaciers).map(({ region, point }) => ({
      id: `${GLACIER}${region.id}`,
      point,
    })),
    ...(boreholesIn(places, year) ? boreholes : []).map(({ id, lat, lon }) => ({
      id: `${BOREHOLE}${id}`,
      point: { latitude: lat, longitude: lon },
    })),
  ];
}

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
  let spots: readonly Spot[] = [];

  /** A borehole's story, with a way to those at its very place, told of in its stead. */
  const ofBorehole = (places: IcePlaces, site: Borehole): MarkerCardContent =>
    boreholeCard(places, site, (other) => {
      teller.show(ofBorehole(places, other));
    });
  const teller = markerTeller('frozen', context, {
    card(id) {
      const places = load.value()?.places;
      if (places === undefined) return null;
      const glacier = places.glaciers.find(({ region }) => id === `${GLACIER}${region.id}`);
      if (glacier !== undefined) return glacierCard(places, glacier, shownYear);
      const site = places.boreholes.find((each) => id === `${BOREHOLE}${each.id}`);
      return site === undefined ? null : ofBorehole(places, site);
    },
    near: (id) => (id.startsWith(GLACIER) ? REGION : GROUND),
    // What it is, and how it changed.
    inSight: 2,
  });

  function draw({ time }: ViewState): void {
    const { year } = time.date;
    const key = `${String(on)}:${load.status()}:${String(year)}`;
    if (key === shownFor) return;
    shownFor = key;
    if (!on) {
      said = null;
      spots = [];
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
    spots = marked(records.places, year);
    // A region's figures are the year's.
    teller.again();
  }

  return {
    show(state) {
      on = frozenHere(state);
      draw(state);
      teller.keep(overEarth(state), spots, context.timeline.travelling());
    },
    pick: teller.go,
    said: () => said,
    load: () => load.report(on),
  };
}
