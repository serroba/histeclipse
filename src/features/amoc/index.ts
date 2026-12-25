/**
 * The Atlantic overturning (#925) on the feature contract (#380): in the years, a row for each
 * source under the slider, the measured flow at 26.5°N (RAPID) and the reconstructions that
 * disagree on whether it has weakened, each on its own scale over the years it shows; and
 * on the globe, the line the array measures across. Loaded with the layer.
 */

import { amocText, loadAmoc, type Amoc } from '../../data/amoc';
import type { ViewState } from '../../state/viewState';
import { feature } from '../feature';
import { loadOnce } from '../../state/loadOnce';
import { amocChart } from './chartModel';
import { createAmocStrip } from './amocStrip';
import { rapidLine } from './rapidLine';

/** Whether the layer shows: on, on Earth's globe, in the years. */
function shownOn(state: ViewState): boolean {
  return (
    state.layers.has('amoc') &&
    state.mode === 'globe' &&
    state.ma === null &&
    state.focus === 'earth'
  );
}

export const amocFeature = feature({
  id: 'amoc',
  needs: ['yearsTrack'],
  watches: (state) => [state.layers, state.mode, state.ma, state.focus, state.yearsWindow],
  mount(context) {
    const strip = createAmocStrip();
    context.yearsTrack.add(strip.root, strip.plot);
    const line = context.globe.addLayer(rapidLine);
    const records = loadOnce<Amoc>({
      fetch: () => loadAmoc(`${context.base}data/amoc/index.json`, context.fetchJson),
      what: 'the AMOC records',
      context,
    });
    let on = false;
    let said: string | null = null;
    let shownFor = '';

    return {
      show(state) {
        on = shownOn(state);
        const year = state.time.date.year;
        const span = context.yearsTrack.shown(state);
        const amoc = records.value();
        const key = [on, records.status(), year, span.first, span.last].join(':');
        if (key === shownFor) return;
        shownFor = key;
        line.update(on);
        if (!on) {
          said = null;
          strip.render(null);
          return;
        }
        if (amoc === null) {
          records.want();
          said =
            records.status() === 'failed'
              ? 'Could not load the AMOC records.'
              : 'Loading the AMOC records…';
          return;
        }
        said = amocText(amoc, year);
        strip.render({ chart: amocChart(amoc, span, year), disputed: amoc.disputed });
      },
      said: () => said,
      load: () => records.report(on),
    };
  },
});
