/**
 * The temperature maps in deep time as a feature (#380, #457, #909): what the bar says of them,
 * and the globe coloured by them. Outside this folder, import from here only (#487). Over the
 * ice ages, in deep time's bar above the slider, global temperature over 800,000 years with the
 * moment marked: the chart the planetary boundaries' story opens on (#434), as part of the layer.
 * While the story has the globe on its Holocene chapter, its own chart shows it, and the bar's
 * does not. Over the years past today its chip says the globe is past the record (#2181): the
 * maps themselves, measured then projected, are drawn with Climate futures'.
 */

import type { Brief } from '../../state/activeLayers';
import type { ViewState } from '../../state/viewState';
import { isAhead, onPaths } from '../../time/present';
import { feature } from '../feature';
import { createChartPart } from './chartPart';
import { createTemperatureLayer } from './temperatureLayer';
import { createWarmPart } from './warmPart';

export { chartShown, maOfChart } from './chartPart';

/** Beside the layer's name past today (#2181): no one has measured those years. */
const PAST_THE_RECORD: Brief = {
  short: 'past the record',
  full: 'Past today nothing is measured. The globe shows the IPCC’s projected change in temperature at the highest level of global warming the path picked has passed by this year, or the latest measured map until it passes the first. The key beside the globe says which.',
};

/** Past the paths' end (#2061), which the clock runs on beyond. */
const PAST_THE_PATHS: Brief = {
  short: 'past the paths',
  full: 'The paths end in 2100. No map is given for later years, so the globe is left uncoloured.',
};

/** Whether the layer is on over the years past today, where the globe's map is a projection. */
function pastToday(state: ViewState): boolean {
  return (
    state.layers.has('temperature') &&
    state.mode === 'globe' &&
    state.ma === null &&
    isAhead(state.time.date.year)
  );
}

export const temperatureFeature = feature({
  id: 'temperature',
  needs: ['temperatureMaps', 'deepTime'],
  watches: (state) => [
    state.layers,
    state.ma,
    state.deepScale,
    state.temperatureModel,
    state.temperatureShow,
    state.warmPast,
    state.warmSea,
    state.mode,
    state.focus,
    state.boundaries,
  ],
  mount(context) {
    const chart = createChartPart(context);
    const warmPart = createWarmPart(context);
    const layer = createTemperatureLayer({
      alongside: [warmPart.load, warmPart.reach],
      dataUrl: (path) => `${context.base}data/${path}`,
      fetchJson: context.fetchJson,
      globe: context.temperatureMaps,
      notify: (message) => {
        context.notify(message);
      },
      // Deep time by name, as `refresh` leaves it alone at the present; and the layer's chip, or
      // it goes on saying it loads.
      arrived: () => {
        context.deepTime.again();
        context.refresh();
      },
    });
    let on = false;
    let brief: Brief | null = null;
    return {
      load: () => layer.load(on),
      brief: () => brief,
      playAxis: (state) => chart.playAxis(state),
      storyDate: () => chart.storyDate(),
      show(state) {
        chart.show(state);
        brief = pastToday(state)
          ? onPaths(state.time.date.year)
            ? PAST_THE_RECORD
            : PAST_THE_PATHS
          : null;
      },
      deepBar(state, moment) {
        on = state.layers.has('temperature');
        const at = {
          ma: moment.ma,
          ice: moment.scale === 'ice',
          uncharted: moment.uncharted ?? false,
        };
        const fields = {
          temperature: layer.view(state, at),
          temperatureDrawn: layer.drawn(state, at),
        };
        // A warm period's map picked, at its moment, in place of the models that run on (#533).
        const warm = warmPart.view(state, moment.ma);
        const picked = warmPart.surface(warm);
        if (picked !== null) {
          context.temperatureMaps.setTemperature(picked);
          const temperature = { ...fields.temperature, warm, changing: true, note: null };
          return { temperature, temperatureDrawn: true };
        }
        fields.temperature = { ...fields.temperature, warm };
        // The measured warming in place of the models' maps, where it has the moment (#1283).
        const measured = chart.deep(state, fields, moment.storyYear ?? null);
        if (measured.surface === null) layer.show(state, at, moment.maPerSecond ?? null);
        else context.temperatureMaps.setTemperature(measured.surface);
        return measured.fields;
      },
    };
  },
});
