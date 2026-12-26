/**
 * Built-up land (#2349), the feature's body: how much of the ground was built or paved over by
 * the year shown, painted on the globe. The maps are Histeclipse Earth's; the world's total is
 * the site's own, so it is said even where the maps cannot be fetched.
 */

import { openBuiltUp, shareAt, type BuiltUpMaps } from '../../data/builtUp';
import { loadBuiltUpWorld, yearCounted, type BuiltUpWorld } from '../../data/builtUpWorld';
import { HISTORY_PAINT_ORDER } from '../../globe/layerHost';
import { monthlyMaps } from '../../globe/monthlyMaps';
import { packedMapLayer } from '../../globe/packedMaps';
import { loadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { packedOf, type Packed } from '../../util/packedImage';
import { travelPace, type FeatureContext, type FeatureInstance } from '../feature';
import { builtColours, GROUND } from './colours';
import { builtUpHere, type BuiltUpNeeds } from './here';
import { builtUpKey } from './key';
import { builtUpBrief, placeWords } from './said';

/** Each map is twenty megabytes once coloured: the one shown, and the next. */
const KEPT = 3;

export function mountBuiltUp(context: FeatureContext<BuiltUpNeeds>): FeatureInstance {
  const world = loadOnce<BuiltUpWorld>({
    fetch: () => loadBuiltUpWorld(context.base, context.fetchJson),
    what: 'how much of the world is built up',
    context,
  });
  const index = loadOnce<BuiltUpMaps>({
    fetch: () => openBuiltUp(context.fetchJson),
    what: 'the maps of built-up land',
    context,
  });
  const key = builtUpKey(context);
  const refresh = () => {
    context.refresh();
  };
  const painted = context.globe.addLayer(
    packedMapLayer(HISTORY_PAINT_ORDER.builtUp, 'builtUp', GROUND),
  );
  const maps = monthlyMaps<BuiltUpMaps>({
    folder: '',
    kept: KEPT,
    index,
    file: ({ years }, year) => {
      const mapped = yearCounted(years, year);
      return mapped === null ? null : String(mapped);
    },
    load: (held, year) => held.picture(Number(year)),
    look: ({ north, south }) => ({ bound: 1, colours: builtColours, north, south }),
    map: 'the map of built-up land',
    paint: (packed) => {
      painted.update(packed);
    },
    notify: (message) => {
      context.notify(message);
    },
    arrived: refresh,
  });
  const pace = travelPace(refresh);
  let on = false;
  let year = 0;
  // A picture's own figures, read back once for the place picked.
  const read = new WeakMap<object, Packed>();
  const told = () => {
    const totals = world.value();
    return on && totals !== null ? builtUpBrief(totals, year) : null;
  };
  const here = (place: ViewState['location']): string | null => {
    const [held, map] = [index.value(), maps.current()];
    const mapped = held === null ? null : yearCounted(held.years, year);
    if (!on || place === null || held === null || map === null || mapped === null) return null;
    const packed = read.get(map) ?? packedOf(map.image);
    read.set(map, packed);
    return placeWords(shareAt(packed, held, place), mapped);
  };

  return {
    show(state: ViewState) {
      on = builtUpHere(state);
      year = state.time.date.year;
      context.evenLight.setEvenLight(on, 'builtUp');
      if (on) world.want();
      const totals = world.value();
      key.show(on && totals !== null ? yearCounted(totals.years, year) : null);
      if (on && !pace.due(context.timeline.travelling())) return;
      maps.show(on, year);
    },
    said: () => told()?.full ?? null,
    brief: told,
    here: ({ location }) => {
      const text = here(location);
      return text === null ? null : { title: 'Built-up land', text, why: 'builtUp' };
    },
    load: () => index.report(on) ?? world.report(on) ?? maps.report(on),
  };
}
