/**
 * Fertiliser (#2081, #508), the feature's body: the nitrogen or the phosphorus on the world's
 * fields in the year shown, painted on the ground. The maps are Histeclipse Earth's; the world's
 * total is the site's own, so it is said even where the maps cannot be fetched.
 */

import { openFertiliser, rateAt, type FertiliserMaps } from '../../data/fertiliser';
import { loadFertiliserWorld, type FertiliserWorld } from '../../data/fertiliserWorld';
import type { Nutrient } from '../../data/nutrients';
import { HISTORY_PAINT_ORDER } from '../../globe/layerHost';
import { monthlyMaps } from '../../globe/monthlyMaps';
import { packedMapLayer } from '../../globe/packedMaps';
import { loadOnce } from '../../state/loadOnce';
import { FERTILISER_DEFAULTS } from '../../state/slices/fertiliser';
import type { ViewState } from '../../state/viewState';
import { packedOf, type Packed } from '../../util/packedImage';
import { travelPace, type FeatureContext, type FeatureInstance } from '../feature';
import { fertiliserColours, topByte } from './colours';
import { fertiliserHere, type FertiliserNeeds } from './here';
import { fertiliserKey } from './key';
import { fertiliserBrief, placeWords, yearMapped } from './said';

/** Each map is about two megabytes once coloured: enough of them to step back and forth. */
const KEPT = 12;

/** The world's totals, the site's own, and Earth's list of the maps: each asked for once. */
const loads = (context: FeatureContext<FertiliserNeeds>) => ({
  world: loadOnce<FertiliserWorld>({
    fetch: () => loadFertiliserWorld(context.base, context.fetchJson),
    what: 'how much fertiliser the world uses',
    context,
  }),
  index: loadOnce<FertiliserMaps>({
    fetch: () => openFertiliser(context.fetchJson),
    what: 'the maps of fertiliser',
    context,
  }),
});

export function mountFertiliser(context: FeatureContext<FertiliserNeeds>): FeatureInstance {
  const { world, index } = loads(context);
  const key = fertiliserKey(context);
  let on = false;
  let year = 0;
  let nutrient: Nutrient = FERTILISER_DEFAULTS.nutrient;
  const painted = context.globe.addLayer(
    packedMapLayer(HISTORY_PAINT_ORDER.fertiliser, 'fertiliser'),
  );
  const maps = monthlyMaps<FertiliserMaps>({
    folder: '',
    kept: KEPT,
    index,
    // Named by nutrient and year, as the two share one cache.
    file: (held, at) => {
      const mapped = yearMapped(held, at);
      return mapped === null ? null : `${nutrient} ${String(mapped)}`;
    },
    load: (held, file) => {
      const [of, at] = file.split(' ');
      return held.picture(of === 'phosphorus' ? of : 'nitrogen', Number(at));
    },
    look: (held) => ({
      bound: topByte(nutrient, held.most(nutrient)),
      colours: fertiliserColours,
      north: held.north,
      south: held.south,
    }),
    map: 'the map of fertiliser',
    paint: (packed) => {
      painted.update(packed);
    },
    notify: (message) => {
      context.notify(message);
    },
    arrived: () => {
      context.refresh();
    },
  });
  const pace = travelPace(() => {
    context.refresh();
  });
  // A picture's own figures, read back once for the place picked.
  const read = new WeakMap<object, Packed>();
  const told = () => {
    const totals = world.value();
    return on && totals !== null ? fertiliserBrief(totals, nutrient, year) : null;
  };
  const here = (place: ViewState['location']): string | null => {
    const [held, map] = [index.value(), maps.current()];
    const mapped = held === null ? null : yearMapped(held, year);
    if (!on || place === null || held === null || map === null || mapped === null) return null;
    const packed = read.get(map) ?? packedOf(map.image);
    read.set(map, packed);
    return placeWords(rateAt(packed, held, held.most(nutrient), place), nutrient, mapped);
  };

  return {
    show(state: ViewState) {
      on = fertiliserHere(state);
      year = state.time.date.year;
      // Another nutrient's map would be read as this one's while its own loads.
      if (state.nutrient !== nutrient) maps.show(false, year);
      nutrient = state.nutrient;
      context.evenLight.setEvenLight(on, 'fertiliser');
      key.show(on ? nutrient : null, year);
      if (on) world.want();
      if (on && !pace.due(context.timeline.travelling())) return;
      maps.show(on, year);
    },
    said: () => told()?.full ?? null,
    brief: told,
    here: ({ location }) => {
      const text = here(location);
      return text === null ? null : { title: 'Fertiliser', text, why: 'fertiliser' };
    },
    load: () => index.report(on) ?? world.report(on) ?? maps.report(on),
  };
}
