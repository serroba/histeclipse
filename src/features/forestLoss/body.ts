/**
 * Forest loss (#503), the feature's body: how much of the forest of 2000 has been lost, what
 * cleared it, or the loss of the year shown, painted over the land. The first two are the site's
 * own maps. The years' are Histeclipse Earth's, and when they cannot be fetched the loss since 2000
 * stands in for them, and the layer offers to try again.
 */

import {
  forestMap,
  loadForestLoss,
  openForestMaps,
  type ForestLoss,
  type ForestMaps,
  type OwnForestMap,
} from '../../data/forestLoss';
import type { ForestView } from '../../data/forestLossViews';
import { HISTORY_PAINT_ORDER } from '../../globe/layerHost';
import { monthlyMaps } from '../../globe/monthlyMaps';
import { packedMapLayer, type PackedMonth } from '../../globe/packedMaps';
import { loadOnce, type LoadOnce } from '../../state/loadOnce';
import { FOREST_LOSS_DEFAULTS } from '../../state/slices/forestLoss';
import type { ViewState } from '../../state/viewState';
import { loadImage } from '../../util/loadImage';
import { packedOf, type Packed } from '../../util/packedImage';
import { travelPace, type FeatureContext, type FeatureInstance } from '../feature';
import { forestColours } from './colours';
import { forestLossHere, type ForestLossNeeds } from './here';
import { forestKey, type KeyShown } from './key';
import { forestBrief, placeWords, yearMapped } from './said';

type Context = FeatureContext<ForestLossNeeds>;

const look = (view: ForestView): Omit<PackedMonth, 'image'> => ({
  bound: 255,
  colours: forestColours(view),
});

interface Shown {
  readonly packed: PackedMonth;
  /** Which map it is: one of the site's own, or a year's. */
  readonly map: OwnForestMap | number;
}

/** Which years there are, and Earth's list of their maps. */
const loads = (context: Context) => ({
  spell: loadOnce<ForestLoss>({
    fetch: () => loadForestLoss(context.base, context.fetchJson),
    what: 'where forest was lost',
    context,
  }),
  index: loadOnce<ForestMaps>({
    fetch: () => openForestMaps(context.fetchJson),
    what: 'the yearly maps of forest loss',
    context,
  }),
});

/** One of the site's own maps, fetched when first wanted. */
function siteMap(context: Context, map: OwnForestMap, what: string) {
  const image = loadOnce<HTMLImageElement>({
    fetch: () => loadImage(forestMap(context.base, map)),
    what,
    context,
  });
  let packed: PackedMonth | null = null;
  return {
    shown(): Shown | null {
      image.want();
      const loaded = image.value();
      if (loaded === null) return null;
      packed ??= { ...look(map), image: loaded };
      return { packed, map };
    },
    report: (on: boolean) => image.report(on),
  };
}

/** The bytes a map was made from, read back once for the place picked. */
function reader() {
  const read = new WeakMap<object, Packed>();
  return ({ packed: { image } }: Shown): Packed => {
    const packed = read.get(image) ?? packedOf(image);
    read.set(image, packed);
    return packed;
  };
}

/** Earth's maps, one for each year; `paint` is given the one to show. */
const yearlyMaps = (
  context: Context,
  index: LoadOnce<ForestMaps>,
  mapped: (year: number) => number | null,
  paint: (packed: PackedMonth | null) => void,
) =>
  monthlyMaps<ForestMaps>({
    folder: '',
    index,
    file: (_, at) => {
      const of = mapped(at);
      return of === null ? null : String(of);
    },
    load: (held, file) => held.picture(Number(file)),
    look: () => look('years'),
    map: 'the map of forest loss',
    paint,
    notify: (message) => {
      context.notify(message);
    },
    arrived: () => {
      context.refresh();
    },
  });

export function mountForestLoss(context: Context): FeatureInstance {
  const { spell, index } = loads(context);
  const own = {
    lost: siteMap(context, 'lost', 'the map of the forest lost'),
    cause: siteMap(context, 'cause', 'the map of what cleared the forest'),
  };
  const key = forestKey(context);
  const pictureOf = reader();
  let on = false;
  let year = 0;
  let view: ForestView = FOREST_LOSS_DEFAULTS.forest;
  /** Earth's map painted: the one asked for, or the one before it while that loads. */
  let fromEarth: PackedMonth | null = null;
  const layer = packedMapLayer(HISTORY_PAINT_ORDER.forestLoss, 'forestLoss');
  const painted = context.globe.addLayer(layer);
  const mapped = (at: number): number | null => {
    const years = spell.value();
    return years === null ? null : yearMapped(years, at);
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
  /** The way drawn: the loss since 2000 stands in for a year's map that did not load. */
  const drawn = (): ForestView => (failed() ? 'lost' : view);
  /** The map for the year shown, once it has loaded. */
  const shown = (): Shown | null => {
    const [at, as] = [mapped(year), drawn()];
    if (!on || at === null) return null;
    if (as !== 'years') return own[as].shown();
    const packed = maps.current();
    return packed === null ? null : { packed, map: at };
  };
  const told = () => {
    const years = spell.value();
    return on && years !== null ? forestBrief(years, view, year) : null;
  };
  const keyShown = (): KeyShown | null => {
    if (!on) return null;
    const at = mapped(year);
    const last = view === 'years' && at !== null && year > at ? `map of ${String(at)}` : null;
    const note = failed() ? 'all since then, as the year’s map did not load' : last;
    return { picked: view, drawn: drawn(), note };
  };

  return {
    show(state: ViewState) {
      on = forestLossHere(state);
      year = state.time.date.year;
      view = state.forest;
      context.evenLight.setEvenLight(on, 'forestLoss');
      if (on) spell.want();
      if (!byYear() || pace.due(context.timeline.travelling())) maps.show(byYear(), year);
      painted.update(fromEarth ?? shown()?.packed ?? null);
      key.show(keyShown());
    },
    said: () => told()?.full ?? null,
    brief: told,
    here: ({ location }) => {
      const [now, years] = [shown(), spell.value()];
      if (location === null || now === null || years === null) return null;
      const text = placeWords(pictureOf(now), years, now.map, location);
      return { title: 'Forest loss', text, why: 'forestLoss' };
    },
    load: () =>
      spell.report(on) ??
      index.report(byYear()) ??
      maps.report(byYear()) ??
      own.lost.report(on) ??
      own.cause.report(on),
  };
}
