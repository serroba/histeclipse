/**
 * Farmland (#503), the feature's body: how much of the land was cropped and grazed in the year
 * shown, painted over it. The last year's map is the site's own. Those before it are Histeclipse
 * Earth's, and when one cannot be fetched the last year's stands in for it, and the layer offers
 * to try again.
 */

import {
  lastFarmland,
  LAST_MAPPED,
  loadFarmland,
  openFarmlandMaps,
  type Farmland,
  type FarmlandMaps,
} from '../../data/farmland';
import { called, stepAt } from '../../data/farmlandTotals';
import { FARMLAND_VIEWS, type FarmlandView } from '../../data/farmlandViews';
import { HISTORY_PAINT_ORDER } from '../../globe/layerHost';
import { monthlyMaps } from '../../globe/monthlyMaps';
import { packedMapLayer, type PackedMonth } from '../../globe/packedMaps';
import { loadOnce, type LoadOnce } from '../../state/loadOnce';
import { FARMLAND_DEFAULTS } from '../../state/slices/farmland';
import type { ViewState } from '../../state/viewState';
import { loadImage } from '../../util/loadImage';
import { packedOf, type Packed } from '../../util/packedImage';
import { travelPace, type FeatureContext, type FeatureInstance } from '../feature';
import { farmlandColours } from './colours';
import { farmlandHere, type FarmlandNeeds } from './here';
import { farmlandKey, type KeyShown } from './key';
import { farmlandBrief, placeWords } from './said';

type Context = FeatureContext<FarmlandNeeds>;
type Picture = PackedMonth['image'];

/** The last map is fetched this many maps before it is due, so playing need not wait for it. */
const SOON = 3;

/** The totals, Earth's list of maps, and the site's own last one. */
const loads = (context: Context) => ({
  world: loadOnce<Farmland>({
    fetch: () => loadFarmland(context.base, context.fetchJson),
    what: 'how much land was farmed',
    context,
  }),
  index: loadOnce<FarmlandMaps>({
    fetch: () => openFarmlandMaps(context.fetchJson),
    what: 'the maps of farmland',
    context,
  }),
  last: loadOnce<HTMLImageElement>({
    fetch: () => loadImage(lastFarmland(context.base)),
    what: `the map of farmland for ${String(LAST_MAPPED)}`,
    context,
  }),
});

/** A picture in the colours of each way of showing it, kept so that going back costs nothing. */
function dresser() {
  const colours = new Map(FARMLAND_VIEWS.map((view) => [view, farmlandColours(view)]));
  const made = new WeakMap<Picture, Map<FarmlandView, PackedMonth>>();
  return (image: Picture, view: FarmlandView): PackedMonth => {
    const dressed = made.get(image) ?? new Map<FarmlandView, PackedMonth>();
    made.set(image, dressed);
    const kept = dressed.get(view);
    if (kept !== undefined) return kept;
    const of = colours.get(view);
    const packed: PackedMonth = { image, bound: 255, ...(of === undefined ? {} : { colours: of }) };
    dressed.set(view, packed);
    return packed;
  };
}

/** The bytes a map was made from, read back once for the place picked. */
function reader() {
  const read = new WeakMap<Picture, Packed>();
  return (image: Picture): Packed => {
    const packed = read.get(image) ?? packedOf(image);
    read.set(image, packed);
    return packed;
  };
}

/** Earth's maps, by their place in the list, so that the next few are those fetched ahead. */
const earthsMaps = (
  context: Context,
  index: LoadOnce<FarmlandMaps>,
  yearOf: (step: number) => number | null,
  paint: (packed: PackedMonth | null) => void,
) =>
  monthlyMaps<FarmlandMaps>({
    folder: '',
    index,
    file: (_, step) => {
      const year = yearOf(step);
      return year === null ? null : String(year);
    },
    load: (held, file) => held.picture(Number(file)),
    look: () => ({ bound: 255 }),
    map: 'the map of farmland',
    paint,
    notify: (message) => {
      context.notify(message);
    },
    arrived: () => {
      context.refresh();
    },
  });

/** Which map stands for a year: its place among Earth's, or `last` for the site's own. */
interface Due {
  readonly step: number;
  readonly year: number;
  readonly last: boolean;
}

function dueFor(world: Farmland | null, year: number): Due | null {
  if (world === null) return null;
  const drawn = [...world.mapped, LAST_MAPPED];
  const step = stepAt(drawn, year);
  if (step === null) return null;
  return { step, year: drawn[step] ?? LAST_MAPPED, last: step === world.mapped.length };
}

export function mountFarmland(context: Context): FeatureInstance {
  const { world, index, last } = loads(context);
  const key = farmlandKey(context);
  const [dress, pictureOf] = [dresser(), reader()];
  let on = false;
  let year = 0;
  let view: FarmlandView = FARMLAND_DEFAULTS.farmland;
  /** The picture painted: the year's, or the one before it while that loads. */
  let picture: Picture | null = null;
  const painted = context.globe.addLayer(packedMapLayer(HISTORY_PAINT_ORDER.farmland, 'farmland'));
  const due = () => (on ? dueFor(world.value(), year) : null);
  const maps = earthsMaps(
    context,
    index,
    (step) => world.value()?.mapped[step] ?? null,
    (packed) => {
      picture = packed?.image ?? picture;
    },
  );
  const pace = travelPace(() => {
    context.refresh();
  });
  const wantsEarth = () => due()?.last === false;
  const failed = () =>
    wantsEarth() && (index.status() === 'failed' || maps.report(true)?.state === 'failed');
  /** The picture for the year shown, or the last one in its place, once it has loaded. */
  const shown = (): { readonly image: Picture; readonly year: number } | null => {
    const now = due();
    if (now === null) return null;
    if (now.last || failed()) {
      last.want();
      const image = last.value();
      return image === null ? null : { image, year: LAST_MAPPED };
    }
    const image = maps.current()?.image;
    return image === undefined ? null : { image, year: now.year };
  };
  const told = () => {
    const held = world.value();
    return on && held !== null ? farmlandBrief(held, view, year) : null;
  };
  const keyShown = (): KeyShown | null => {
    const now = due();
    if (now === null) return null;
    const apart = now.year === year ? null : `map of ${called(now.year)}`;
    const instead = `map of ${called(LAST_MAPPED)}, as this year’s did not load`;
    return { view, note: failed() ? instead : apart };
  };
  const paint = () => {
    picture = due() === null ? null : (shown()?.image ?? picture);
    painted.update(picture === null ? null : dress(picture, view));
  };

  return {
    show(state: ViewState) {
      on = farmlandHere(state);
      year = state.time.date.year;
      view = state.farmland;
      context.evenLight.setEvenLight(on, 'farmland');
      if (on) world.want();
      const now = due();
      if (now !== null && now.step + SOON >= (world.value()?.mapped.length ?? 0)) last.want();
      const asks = now !== null && !now.last;
      if (!asks || pace.due(context.timeline.travelling())) maps.show(asks, now?.step ?? 0);
      paint();
      key.show(keyShown());
    },
    said: () => told()?.full ?? null,
    brief: told,
    here: ({ location }) => {
      const now = shown();
      if (location === null || now === null) return null;
      const text = placeWords(pictureOf(now.image), now.year, location);
      return { title: 'Farmland', text, why: 'farmland' };
    },
    load: () =>
      world.report(on) ??
      index.report(wantsEarth()) ??
      maps.report(wantsEarth()) ??
      last.report(due()?.last === true),
  };
}
