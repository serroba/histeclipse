/**
 * The temperature maps in deep time as a feature (#380, #457, #909): what the bar says of them,
 * and the globe coloured by them. Outside this folder, import from here only (#487). Over the
 * ice ages, in deep time's bar above the slider, global temperature over 800,000 years with the
 * moment marked: the chart the planetary boundaries' story opens on (#434), as part of the layer.
 * While the story has the globe on its Holocene chapter, its own chart shows it, and the bar's
 * does not. Over the years, from 1850, the globe coloured by the change since 1850–1900 (#2181).
 */

import { showingYearsWarming } from '../../state/warmingShown';
import { feature } from '../feature';
import { lazyInstance } from '../lazyFeature';
import { createChartPart } from './chartPart';
import { createTemperatureLayer } from './temperatureLayer';

export { chartShown, maOfChart } from './chartPart';

export const temperatureFeature = feature({
  id: 'temperature',
  needs: ['temperatureMaps', 'deepTime', 'evenLight', 'globeKey'],
  watches: (state) => [
    state.layers,
    state.ma,
    state.deepScale,
    state.temperatureModel,
    state.temperatureShow,
    state.mode,
    state.focus,
    state.boundaries,
    // Over the years: whether the globe has it, and the path past today (#2181).
    showingYearsWarming(state),
    state.climate.scenario,
  ],
  mount(context) {
    const chart = createChartPart(context);
    const layer = createTemperatureLayer({
      dataUrl: (path) => `${context.base}data/${path}`,
      fetchJson: context.fetchJson,
      globe: context.temperatureMaps,
      notify: (message) => {
        context.notify(message);
      },
      arrived: () => {
        context.deepTime.again();
      },
    });
    const years = lazyInstance(
      {
        id: 'temperature',
        wanted: showingYearsWarming,
        body: () => import('./yearsGlobe').then(({ mountYearsGlobe }) => mountYearsGlobe),
      },
      context,
    );
    let on = false;
    let inYears = false;
    return {
      load: () => (inYears ? (years.load?.() ?? null) : layer.load(on)),
      said: () => years.said?.() ?? null,
      here: (state) => years.here?.(state) ?? null,
      playAxis: (state) => chart.playAxis(state),
      storyDate: () => chart.storyDate(),
      show(state, jdTT) {
        inYears = state.ma === null;
        chart.show(state);
        years.show?.(state, jdTT);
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
        // The measured warming in place of the models' maps, where it has the moment (#1283).
        const measured = chart.deep(state, fields, moment.storyYear ?? null);
        if (measured.surface === null) layer.show(state, at, moment.maPerSecond ?? null);
        else context.temperatureMaps.setTemperature(measured.surface);
        return measured.fields;
      },
    };
  },
});
