/**
 * Land water (#506), the feature's body: the change since 2003, or the water in the year shown,
 * painted on the land. The change is the site's own map. The years' are Histeclipse Earth's, and
 * when they cannot be fetched the change stands in for them, and the layer offers to try again.
 */

import {
  loadLandWaterWorld,
  openLandWater,
  trendMap,
  waterAt,
  type LandWaterMaps,
  type LandWaterScale,
  type LandWaterWorld,
} from '../../data/landWater';
import type { LandWaterView } from '../../data/landWaterViews';
import { HISTORY_PAINT_ORDER } from '../../globe/layerHost';
import { monthlyMaps } from '../../globe/monthlyMaps';
import { packedMapLayer, type PackedMonth } from '../../globe/packedMaps';
import { loadOnce, type LoadOnce } from '../../state/loadOnce';
import { LAND_WATER_DEFAULTS } from '../../state/slices/landWater';
import type { ViewState } from '../../state/viewState';
import { loadImage } from '../../util/loadImage';
import { packedOf, type Packed } from '../../util/packedImage';
import { travelPace, type FeatureContext, type FeatureInstance } from '../feature';
import { waterColours } from './colours';
import { landWaterHere, type LandWaterNeeds } from './here';
import { landWaterKey, type KeyShown } from './key';
import { landWaterBrief, missed, placeWords, yearMapped } from './said';

/** The land's total and the change's map, the site's own, and Earth's list of the years' maps. */
const loads = (context: FeatureContext<LandWaterNeeds>) => ({
  world: loadOnce<LandWaterWorld>({
    fetch: () => loadLandWaterWorld(context.base, context.fetchJson),
    what: 'how much water the land holds',
    context,
  }),
  change: loadOnce<HTMLImageElement>({
    fetch: () => loadImage(trendMap(context.base)),
    what: 'the map of the land’s water since 2003',
    context,
  }),
  index: loadOnce<LandWaterMaps>({
    fetch: () => openLandWater(context.fetchJson),
    what: 'the yearly maps of the land’s water',
    context,
  }),
});

const look = (view: LandWaterView, scale: LandWaterScale): Omit<PackedMonth, 'image'> => ({
  bound: 255,
  colours: waterColours(view, scale),
});

/** The values a map was made from, read back once for the place picked. */
function reader() {
  const read = new WeakMap<object, Packed>();
  return (image: PackedMonth['image'], scale: LandWaterScale, place: ViewState['location']) => {
    if (place === null) return null;
    const packed = read.get(image) ?? packedOf(image);
    read.set(image, packed);
    return waterAt(packed, scale, place);
  };
}

interface Shown {
  readonly packed: PackedMonth;
  readonly scale: LandWaterScale;
  /** The year it is of; null for the change since 2003. */
  readonly year: number | null;
}

/** What the key says beside its scale: whose map stays, or why there is none of the year's. */
function noteOf(world: LandWaterWorld, view: LandWaterView, year: number, failed: boolean) {
  if (view === 'trend') return null;
  if (missed(world, year)) return `too few months measured in ${String(year)}`;
  if (failed) return 'the change since 2003, as the year’s map did not load';
  return year > world.last ? `map of ${String(world.last)}` : null;
}

/** Earth's maps, one for each year that has one; `paint` is given the one to show. */
const yearlyMaps = (
  context: FeatureContext<LandWaterNeeds>,
  index: LoadOnce<LandWaterMaps>,
  mapped: (year: number) => number | null,
  paint: (packed: PackedMonth | null) => void,
) =>
  monthlyMaps<LandWaterMaps>({
    folder: '',
    index,
    file: (_, at) => {
      const of = mapped(at);
      return of === null ? null : String(of);
    },
    load: (held, file) => held.picture(Number(file)),
    look: ({ scale }) => look('years', scale),
    map: 'the map of the land’s water',
    paint,
    notify: (message) => {
      context.notify(message);
    },
    arrived: () => {
      context.refresh();
    },
  });

export function mountLandWater(context: FeatureContext<LandWaterNeeds>): FeatureInstance {
  const { world, change, index } = loads(context);
  const key = landWaterKey(context);
  const valuesAt = reader();
  let on = false;
  let year = 0;
  let view: LandWaterView = LAND_WATER_DEFAULTS.landWater;
  /** Earth's map painted: the one asked for, or the one before it while that loads. */
  let fromEarth: PackedMonth | null = null;
  let changePacked: PackedMonth | null = null;
  const painted = context.globe.addLayer(
    packedMapLayer(HISTORY_PAINT_ORDER.landWater, 'landWater'),
  );
  const mapped = (at: number): number | null => {
    const totals = world.value();
    return totals === null ? null : yearMapped(totals, at);
  };
  const maps = yearlyMaps(context, index, mapped, (packed) => {
    fromEarth = packed;
  });
  const pace = travelPace(() => {
    context.refresh();
  });
  const byYear = () => on && view === 'years';
  const failed = () =>
    byYear() && (index.status() === 'failed' || maps.report(true)?.state === 'failed');
  /** The change since 2003, once its file has loaded; none before it starts. */
  const changeShown = (totals: LandWaterWorld): Shown | null => {
    change.want();
    const image = change.value();
    if (image === null || year < totals.first) return null;
    changePacked ??= { ...look('trend', totals.scale), image };
    return { packed: changePacked, scale: totals.scale, year: null };
  };
  /** The map for the year shown, once it has loaded. */
  const shown = (): Shown | null => {
    const totals = world.value();
    if (!on || totals === null) return null;
    if (view === 'trend') return changeShown(totals);
    const of = yearMapped(totals, year);
    if (of === null) return null;
    if (failed()) return changeShown(totals);
    const [held, packed] = [index.value(), maps.current()];
    return held === null || packed === null ? null : { packed, scale: held.scale, year: of };
  };
  const told = () => {
    const totals = world.value();
    return on && totals !== null ? landWaterBrief(totals, view, year) : null;
  };
  const keyShown = (): KeyShown | null => {
    if (!on) return null;
    const totals = world.value();
    const drawn = failed() && mapped(year) !== null ? 'trend' : view;
    const note = totals === null ? null : noteOf(totals, view, year, failed());
    return { picked: view, drawn, note };
  };

  return {
    show(state: ViewState) {
      on = landWaterHere(state);
      year = state.time.date.year;
      view = state.landWater;
      context.evenLight.setEvenLight(on, 'landWater');
      if (on) world.want();
      if (!byYear() || pace.due(context.timeline.travelling())) maps.show(byYear(), year);
      painted.update(fromEarth ?? shown()?.packed ?? null);
      key.show(keyShown());
    },
    said: () => told()?.full ?? null,
    brief: told,
    here: ({ location }) => {
      const [now, totals] = [location === null ? null : shown(), world.value()];
      if (now === null || totals === null) return null;
      const text = placeWords(valuesAt(now.packed.image, now.scale, location), totals, now.year);
      return { title: 'Land water', text, why: 'landWater' };
    },
    load: () =>
      world.report(on) ?? index.report(byYear()) ?? maps.report(byYear()) ?? change.report(on),
  };
}
