/**
 * The Roman mines on the globe (#2079), the feature's body: a light at each mine of Oxford's
 * database in the years it was at work, coloured by what it dug, brightest where its dates leave
 * no doubt and faint where it has none; the well-known ones named. A tap on a name flies to the
 * mine, told of in the corner of the view.
 */

import { loadRomanMines, type RomanMines } from '../../data/romanMines';
import type { Brief } from '../../state/activeLayers';
import { loadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { placesLayer } from '../../globe/placesLayer';
import { pinSpots, ringPins } from '../../globe/ringPins';
import { markerTeller, type Spot } from '../../ui/told/markers';
import { overEarth } from '../../ui/told/onEarth';
import { travelPace, type FeatureContext, type FeatureInstance } from '../feature';
import { mineCard } from './mineCard';
import { mineNear } from './near';
import {
  countIn,
  GROUPS,
  grouped,
  MINE_TINT,
  minesBrief,
  minesLight,
  minesSaid,
  namedIn,
} from './worked';

/** The file, and its mines by the colour they are drawn in. */
interface Mines {
  readonly file: RomanMines;
  readonly by: ReturnType<typeof grouped>;
}

/** How near a tap takes the camera, Earth radii from its centre: the mine, and the land round it. */
const NEAR = 1.05;

/** The well-known ones' names. */
const minePins = ringPins({ kind: 'mine', priority: 'mines', what: 'a Roman mine' });

export function mountAncientMining(
  context: FeatureContext<'cards' | 'camera' | 'timeline'>,
): FeatureInstance {
  const load = loadOnce<Mines>({
    fetch: async () => {
      const file = await loadRomanMines(context.base, context.fetchJson);
      return { file, by: grouped(file) };
    },
    what: 'the Roman mines',
    context,
  });
  const lights = GROUPS.map(() => context.globe.addLayer(placesLayer));
  const names = context.globe.addLayer(minePins);
  const pace = travelPace(() => {
    context.refresh();
  });
  let on = false;
  let told: { readonly said: string; readonly brief: Brief | null } | null = null;
  let drawnYear: number | null = null;
  let spots: readonly Spot[] = [];
  const teller = markerTeller('mine', context, {
    card(id) {
      const file = load.value()?.file;
      const mine = file?.mines[Number(id)];
      return file === undefined || mine === undefined ? null : mineCard(file, mine);
    },
    near: () => NEAR,
    // What it is, what it dug, and the years it did.
    inSight: 4,
  });

  function hide(): void {
    told = null;
    if (drawnYear === null) return;
    drawnYear = null;
    spots = [];
    for (const light of lights) light.update(null);
    names.update(null);
  }

  function draw({ file, by }: Mines, year: number): void {
    if (year === drawnYear || !pace.due(context.timeline.travelling())) return;
    drawnYear = year;
    GROUPS.forEach((group, i) => {
      const tint = MINE_TINT[group];
      const light = minesLight(by[group], year);
      lights[i]?.update({ at: by[group], light, tint, heart: tint, adds: false });
    });
    const named = namedIn(file, year);
    names.update(named);
    spots = pinSpots(named);
    const counts = countIn(file, year);
    told = { said: minesSaid(counts, year), brief: minesBrief(counts, year) };
  }

  return {
    show(state: ViewState) {
      on = state.layers.has('ancientMining') && state.mode === 'globe' && state.ma === null;
      if (on) load.want();
      const mines = load.value();
      if (!on || mines === null) hide();
      else draw(mines, state.time.date.year);
      teller.keep(overEarth(state), spots, context.timeline.travelling());
    },
    pick: teller.go,
    said: () => told?.said ?? null,
    brief: () => told?.brief ?? null,
    here(state) {
      const file = load.value()?.file;
      return on && file !== undefined && state.location !== null
        ? mineNear(file, state.location, state.time.date.year)
        : null;
    },
    load: () => load.report(on),
  };
}
