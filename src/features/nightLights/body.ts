/**
 * The lights people leave on at night (#2081), the feature's body: the whole globe as at night,
 * with the lights of the year shown. The maps are Histeclipse Earth's; how much of the world is
 * brightly lit is the site's own, so it is said even where the maps cannot be fetched.
 */

import { openNightLights, type NightLights } from '../../data/nightLights';
import { loadNightLightsWorld, type NightLightsWorld } from '../../data/nightLightsWorld';
import { monthlyMaps } from '../../globe/monthlyMaps';
import { loadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { travelPace, type FeatureContext, type FeatureInstance } from '../feature';
import { lightColours, nightLightsLayer } from './lights';
import { lightsBrief, lightsSaid, yearLit } from './said';

/** Each map is twenty megabytes once coloured: the one shown, and those fetched ahead. */
const KEPT = 4;

export function mountNightLights(context: FeatureContext<'timeline'>): FeatureInstance {
  const world = loadOnce<NightLightsWorld>({
    fetch: () => loadNightLightsWorld(context.base, context.fetchJson),
    what: 'how much of the world is lit at night',
    context,
  });
  const index = loadOnce<NightLights>({
    fetch: () => openNightLights(context.fetchJson),
    what: 'the maps of the lights at night',
    context,
  });
  const painted = context.globe.addLayer(nightLightsLayer);
  const maps = monthlyMaps<NightLights>({
    folder: '',
    kept: KEPT,
    index,
    load: (lights, year) => lights.picture(Number(year)),
    file: (lights, at) => {
      const year = yearLit(lights, at);
      return year === null ? null : String(year);
    },
    look: () => ({ bound: 1, colours: lightColours }),
    map: 'the lights at night',
    paint: (map) => {
      const lights = index.value();
      painted.update(map === null || lights === null ? null : { ...lights, map });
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
  let on = false;
  let year = 0;

  return {
    show(state: ViewState) {
      on = state.layers.has('nightLights') && state.mode === 'globe' && state.ma === null;
      year = state.time.date.year;
      if (on) world.want();
      if (on && !pace.due(context.timeline.travelling())) return;
      maps.show(on, year);
    },
    said() {
      const totals = world.value();
      return on && totals !== null ? lightsSaid(totals, year) : null;
    },
    brief() {
      const totals = world.value();
      return on && totals !== null ? lightsBrief(totals, year) : null;
    },
    load: () => index.report(on) ?? world.report(on) ?? maps.report(on),
  };
}
