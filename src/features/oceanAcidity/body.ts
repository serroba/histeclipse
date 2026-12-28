/**
 * Ocean acidity (#504), the feature's body: one of three maps of the sea's surface in the year
 * shown, painted on it. The maps are Histeclipse Earth's. When they cannot be fetched, the one
 * map the site keeps, its last year's, stands in for them, and the layer offers to try again.
 */

import type { AcidityMap } from '../../data/acidityMaps';
import {
  acidityAt,
  loadAcidityWorld,
  openAcidity,
  siteMap,
  type AcidityMaps,
  type AcidityScales,
  type AcidityWorld,
} from '../../data/oceanAcidity';
import { HISTORY_PAINT_ORDER } from '../../globe/layerHost';
import { monthlyMaps } from '../../globe/monthlyMaps';
import { packedMapLayer, type PackedMonth } from '../../globe/packedMaps';
import { loadOnce } from '../../state/loadOnce';
import { OCEAN_ACIDITY_DEFAULTS } from '../../state/slices/oceanAcidity';
import type { ViewState } from '../../state/viewState';
import { loadImage } from '../../util/loadImage';
import { packedOf, type Packed } from '../../util/packedImage';
import { travelPace, type FeatureContext, type FeatureInstance } from '../feature';
import { acidityColours } from './colours';
import { oceanAcidityHere, type OceanAcidityNeeds } from './here';
import { acidityKey } from './key';
import { acidityBrief, placeWords, yearMapped } from './said';

/** Each map is a quarter of a megabyte once coloured: every year of one can be kept. */
const KEPT = 42;

/** The world's curve, the site's own, and Earth's list of the maps: each asked for once. */
const loads = (context: FeatureContext<OceanAcidityNeeds>) => ({
  world: loadOnce<AcidityWorld>({
    fetch: () => loadAcidityWorld(context.base, context.fetchJson),
    what: 'how acid the sea has become',
    context,
  }),
  index: loadOnce<AcidityMaps>({
    fetch: () => openAcidity(context.fetchJson),
    what: 'the maps of the sea’s acidity',
    context,
  }),
});

const look = (map: AcidityMap, scales: AcidityScales): Omit<PackedMonth, 'image'> => ({
  bound: 255,
  colours: acidityColours(map, scales),
});

/** The site's own map, asked for only once Earth's are out of reach, in the colours picked. */
function standIn(context: FeatureContext<OceanAcidityNeeds>) {
  let asked: Promise<void> | null = null;
  let image: HTMLImageElement | null = null;
  const made = new Map<AcidityMap, PackedMonth>();
  return (world: AcidityWorld | null, map: AcidityMap): PackedMonth | null => {
    if (world === null) return null;
    // Without it too, the ground stays as it is: the layer already says that its maps failed.
    asked ??= loadImage(siteMap(context.base, world)).then(
      (loaded) => {
        image = loaded;
        context.refresh();
      },
      () => undefined,
    );
    if (image === null) return null;
    const packed = made.get(map) ?? { ...look(map, world.scales), image };
    made.set(map, packed);
    return packed;
  };
}

/** The values a map was made from, read back once for the place picked. */
function reader() {
  const read = new WeakMap<object, Packed>();
  return (image: PackedMonth['image'], scales: AcidityScales, place: ViewState['location']) => {
    if (place === null) return null;
    const packed = read.get(image) ?? packedOf(image);
    read.set(image, packed);
    return acidityAt(packed, scales, place);
  };
}

interface Shown {
  readonly packed: PackedMonth;
  readonly scales: AcidityScales;
  readonly year: number;
}

export function mountOceanAcidity(context: FeatureContext<OceanAcidityNeeds>): FeatureInstance {
  const { world, index } = loads(context);
  const key = acidityKey(context);
  const spare = standIn(context);
  const valuesAt = reader();
  let on = false;
  let year = 0;
  let map: AcidityMap = OCEAN_ACIDITY_DEFAULTS.acidity;
  /** Earth's map painted: the one asked for, or the one before it while that loads. */
  let fromEarth: PackedMonth | null = null;
  const painted = context.globe.addLayer(
    packedMapLayer(HISTORY_PAINT_ORDER.oceanAcidity, 'oceanAcidity'),
  );
  const maps = monthlyMaps<AcidityMaps>({
    folder: '',
    kept: KEPT,
    index,
    // Named by map and year, as the three share one cache.
    file: (held, at) => {
      const mapped = yearMapped(held, at);
      return mapped === null ? null : `${map} ${String(mapped)}`;
    },
    load: (held, file) => held.picture(Number(file.split(' ')[1])),
    look: (held) => look(map, held.scales),
    map: 'the map of the sea’s acidity',
    paint: (packed) => {
      fromEarth = packed;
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
  const failed = () => index.status() === 'failed' || maps.report(on)?.state === 'failed';
  /** The map for the year shown, once it has loaded, and which year it is of. */
  const shown = (): Shown | null => {
    if (!on) return null;
    const [held, totals, packed] = [index.value(), world.value(), maps.current()];
    const mapped = held === null ? null : yearMapped(held, year);
    if (held !== null && packed !== null && mapped !== null)
      return { packed, scales: held.scales, year: mapped };
    if (!failed() || totals === null || yearMapped(totals, year) === null) return null;
    const own = spare(totals, map);
    return own === null ? null : { packed: own, scales: totals.scales, year: totals.last };
  };
  const told = () => {
    const totals = world.value();
    return on && totals !== null ? acidityBrief(totals, map, year) : null;
  };

  return {
    show(state: ViewState) {
      on = oceanAcidityHere(state);
      year = state.time.date.year;
      // Another map's colours would be read as this one's while its own loads.
      if (state.acidity !== map) maps.show(false, year);
      map = state.acidity;
      context.evenLight.setEvenLight(on, 'oceanAcidity');
      if (on) world.want();
      if (!on || pace.due(context.timeline.travelling())) maps.show(on, year);
      const now = shown();
      painted.update(fromEarth ?? now?.packed ?? null);
      key.show(on ? map : null, now === null || now.year === year ? null : now.year);
    },
    said: () => told()?.full ?? null,
    brief: told,
    here: ({ location }) => {
      const now = location === null ? null : shown();
      if (now === null) return null;
      const text = placeWords(valuesAt(now.packed.image, now.scales, location), now.year);
      return { title: 'Ocean acidity', text, why: 'oceanAcidity' };
    },
    load: () => index.report(on) ?? world.report(on) ?? maps.report(on),
  };
}
