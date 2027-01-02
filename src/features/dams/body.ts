/**
 * The world's dams on the globe (#2081), the feature's body: a light at each from the year it was
 * built, wider for more room for water behind it; the largest and the best known named. A tap on a
 * name flies to the dam, told of in the corner of the view. The strip under the years draws the room behind them all (`years/damsStrip.ts`).
 */

import { loadDams } from '../../data/dams';
import { loadDamsWorld } from '../../data/damsWorld';
import { placesLayer } from '../../globe/placesLayer';
import { pinSpots, ringPins } from '../../globe/ringPins';
import type { Brief } from '../../state/activeLayers';
import { loadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { markerTeller, type Spot } from '../../ui/told/markers';
import { overEarth } from '../../ui/told/onEarth';
import { travelPace, type FeatureContext, type FeatureInstance } from '../feature';
import { damCard } from './damCard';
import { damsNear } from './near';
import {
  DAM_TINT,
  damsBrief,
  damsLight,
  damsSaid,
  damsYear,
  GROUPS,
  namedIn,
  standing,
  type Standing,
} from './standing';

/** How near a tap takes the camera, Earth radii from its centre: the dam, and the lake behind it. */
const NEAR = 1.08;

const damPins = ringPins({ kind: 'dam', priority: 'dams', what: 'a dam' });

export function mountDams(
  context: FeatureContext<'cards' | 'camera' | 'timeline'>,
): FeatureInstance {
  const load = loadOnce<Standing>({
    fetch: async () => {
      const [file, world] = await Promise.all([
        loadDams(context.fetchJson),
        loadDamsWorld(context.base, context.fetchJson),
      ]);
      return standing(file, world);
    },
    what: 'the dams',
    context,
  });
  const lights = GROUPS.map(() => context.globe.addLayer(placesLayer));
  const names = context.globe.addLayer(damPins);
  const pace = travelPace(() => {
    context.refresh();
  });
  let on = false;
  let told: { readonly said: string; readonly brief: Brief } | null = null;
  let drawnYear: number | null = null;
  let spots: readonly Spot[] = [];
  const teller = markerTeller('dam', context, {
    card(id) {
      const all = load.value();
      const dam = all?.file.named.find((each) => String(each.dam) === id);
      return all === null || dam === undefined ? null : damCard(all, dam);
    },
    near: () => NEAR,
    // What it is, when it was built, and its room for water.
    inSight: 3,
  });

  function hide(): void {
    told = null;
    if (drawnYear === null) return;
    drawnYear = null;
    spots = [];
    for (const light of lights) light.update(null);
    names.update(null);
  }

  function draw(all: Standing, year: number): void {
    if (told !== null && year === drawnYear) return;
    if (!pace.due(context.timeline.travelling())) return;
    const held = damsYear(all, year);
    drawnYear = year;
    GROUPS.forEach((group, i) => {
      const light = damsLight(all, group, held);
      lights[i]?.update({ at: all.file[group], light, ...DAM_TINT[group], adds: false });
    });
    const named = namedIn(all, held);
    names.update(named);
    spots = pinSpots(named);
    told = { said: damsSaid(all, year), brief: damsBrief(all, year) };
  }

  return {
    show(state: ViewState) {
      on = state.layers.has('dams') && state.mode === 'globe' && state.ma === null;
      if (on) load.want();
      const all = load.value();
      if (!on || all === null) hide();
      else draw(all, state.time.date.year);
      teller.keep(overEarth(state), spots, context.timeline.travelling());
    },
    pick: teller.go,
    said: () => told?.said ?? null,
    brief: () => told?.brief ?? null,
    here(state) {
      const all = load.value();
      return on && all !== null && state.location !== null
        ? damsNear(all, state.location, state.time.date.year)
        : null;
    },
    load: () => load.report(on),
  };
}
