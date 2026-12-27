/**
 * Haze and dust (#507), the feature's body: the average, the change since 2003, or the year shown,
 * painted over land and sea. The first two are the site's own maps. The years' are Histeclipse
 * Earth's, and when they cannot be fetched the average stands in for them, and the layer offers to
 * try again.
 */

import { squareAt, type Scale } from '../../data/degreeMaps';
import {
  loadHazeWorld,
  openHaze,
  ownMap,
  type HazeMaps,
  type HazeWorld,
  type OwnMap,
} from '../../data/haze';
import type { HazeView } from '../../data/hazeViews';
import { HISTORY_PAINT_ORDER } from '../../globe/layerHost';
import { monthlyMaps } from '../../globe/monthlyMaps';
import { packedMapLayer, type PackedMonth } from '../../globe/packedMaps';
import { loadOnce, type LoadOnce } from '../../state/loadOnce';
import { HAZE_DEFAULTS } from '../../state/slices/haze';
import type { ViewState } from '../../state/viewState';
import { loadImage } from '../../util/loadImage';
import { packedOf, type Packed } from '../../util/packedImage';
import { travelPace, type FeatureContext, type FeatureInstance } from '../feature';
import { hazeColours } from './colours';
import { hazeHere, type HazeNeeds } from './here';
import { hazeKey, type KeyShown } from './key';
import { hazeBrief, placeWords, yearMapped } from './said';

const look = (view: HazeView, scale: Scale): Omit<PackedMonth, 'image'> => ({
  bound: 255,
  colours: hazeColours(view, scale),
});

interface Shown {
  readonly packed: PackedMonth;
  readonly scale: Scale;
  /** Which map it is: one of the site's own, or a year's. */
  readonly map: OwnMap | number;
}

/** The curves, and Earth's list of the years' maps. */
const loads = (context: FeatureContext<HazeNeeds>) => ({
  world: loadOnce<HazeWorld>({
    fetch: () => loadHazeWorld(context.base, context.fetchJson),
    what: 'how hazy the air is',
    context,
  }),
  index: loadOnce<HazeMaps>({
    fetch: () => openHaze(context.fetchJson),
    what: 'the yearly maps of the haze',
    context,
  }),
});

/** One of the site's own maps, fetched when first wanted. */
function siteMap(context: FeatureContext<HazeNeeds>, map: OwnMap, what: string) {
  const image = loadOnce<HTMLImageElement>({
    fetch: () => loadImage(ownMap(context.base, map)),
    what,
    context,
  });
  let packed: PackedMonth | null = null;
  return {
    shown({ scales }: HazeWorld): Shown | null {
      image.want();
      const loaded = image.value();
      if (loaded === null) return null;
      packed ??= { ...look(map, scales[map]), image: loaded };
      return { packed, scale: scales[map], map };
    },
    report: (on: boolean) => image.report(on),
  };
}

/** The values a map was made from, read back once for the place picked. */
function reader() {
  const read = new WeakMap<object, Packed>();
  return ({ packed: { image }, scale }: Shown, place: NonNullable<ViewState['location']>) => {
    const packed = read.get(image) ?? packedOf(image);
    read.set(image, packed);
    return squareAt(packed, scale, place);
  };
}

/** Earth's maps, one for each year; `paint` is given the one to show. */
const yearlyMaps = (
  context: FeatureContext<HazeNeeds>,
  index: LoadOnce<HazeMaps>,
  mapped: (year: number) => number | null,
  paint: (packed: PackedMonth | null) => void,
) =>
  monthlyMaps<HazeMaps>({
    folder: '',
    index,
    file: (_, at) => {
      const of = mapped(at);
      return of === null ? null : String(of);
    },
    load: (held, file) => held.picture(Number(file)),
    look: ({ scale }) => look('years', scale),
    map: 'the map of the haze',
    paint,
    notify: (message) => {
      context.notify(message);
    },
    arrived: () => {
      context.refresh();
    },
  });

export function mountHaze(context: FeatureContext<HazeNeeds>): FeatureInstance {
  const { world, index } = loads(context);
  const own = {
    average: siteMap(context, 'average', 'the map of how hazy the air is'),
    change: siteMap(context, 'change', 'the map of how the haze has changed'),
  };
  const key = hazeKey(context);
  const squareOf = reader();
  let on = false;
  let year = 0;
  let view: HazeView = HAZE_DEFAULTS.haze;
  /** Earth's map painted: the one asked for, or the one before it while that loads. */
  let fromEarth: PackedMonth | null = null;
  const painted = context.globe.addLayer(packedMapLayer(HISTORY_PAINT_ORDER.haze, 'haze'));
  const mapped = (at: number): number | null => {
    const figures = world.value();
    return figures === null ? null : yearMapped(figures, at);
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
  /** The way drawn: the average stands in for a year's map that did not load. */
  const drawn = (): HazeView => (failed() ? 'average' : view);
  /** The map for the year shown, once it has loaded. */
  const shown = (): Shown | null => {
    const [figures, at, as] = [world.value(), mapped(year), drawn()];
    if (!on || figures === null || at === null) return null;
    if (as !== 'years') return own[as].shown(figures);
    const [held, packed] = [index.value(), maps.current()];
    return held === null || packed === null ? null : { packed, scale: held.scale, map: at };
  };
  const told = () => {
    const figures = world.value();
    return on && figures !== null ? hazeBrief(figures, view, year) : null;
  };
  const keyShown = (): KeyShown | null => {
    if (!on) return null;
    const at = mapped(year);
    const last = view === 'years' && at !== null && year > at ? `map of ${String(at)}` : null;
    const note = failed() ? 'the average, as the year’s map did not load' : last;
    return { picked: view, drawn: drawn(), note };
  };

  return {
    show(state: ViewState) {
      on = hazeHere(state);
      year = state.time.date.year;
      view = state.haze;
      context.evenLight.setEvenLight(on, 'haze');
      if (on) world.want();
      if (!byYear() || pace.due(context.timeline.travelling())) maps.show(byYear(), year);
      painted.update(fromEarth ?? shown()?.packed ?? null);
      key.show(keyShown());
    },
    said: () => told()?.full ?? null,
    brief: told,
    here: ({ location }) => {
      const [now, figures] = [shown(), world.value()];
      if (location === null || now === null || figures === null) return null;
      const text = placeWords(squareOf(now, location), figures, now.map, location);
      return { title: 'Haze and dust', text, why: 'haze' };
    },
    load: () =>
      world.report(on) ??
      index.report(byYear()) ??
      maps.report(byYear()) ??
      own.average.report(on) ??
      own.change.report(on),
  };
}
