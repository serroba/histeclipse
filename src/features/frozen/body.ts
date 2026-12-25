/**
 * Ice and snow, the feature's body (#529): loaded the first time the layer is on. Its five files
 * load together, then the panel shows each year as the years move.
 */

import { loadIceRecords, type IceRecords } from '../../data/iceRecords';
import { loadOnce } from '../../state/loadOnce';
import type { FeatureContext, FeatureInstance } from '../feature';
import { iceView } from './chartModel';
import { frozenHere } from './here';
import { frozenPanel } from './panel';

export function mountFrozen(context: FeatureContext): FeatureInstance {
  const panel = context.globe.addLayer(frozenPanel);
  const load = loadOnce<IceRecords>({
    fetch: () => loadIceRecords(context.base, context.fetchJson),
    what: 'the records of ice and snow',
    context,
  });
  let on = false;
  let said: string | null = null;
  // What was last shown, so the moments of one year cost nothing.
  let shownFor = '';
  return {
    show(state) {
      on = frozenHere(state);
      const { year } = state.time.date;
      const key = `${String(on)}:${load.status()}:${String(year)}`;
      if (key === shownFor) return;
      shownFor = key;
      if (!on) {
        said = null;
        panel.update(null);
        return;
      }
      load.want();
      const records = load.value();
      if (records === null) {
        said =
          load.status() === 'failed'
            ? 'Could not load the records of ice and snow.'
            : 'Loading the records of ice and snow…';
        return;
      }
      const view = iceView(records, year);
      said = view.text;
      panel.update(view);
    },
    said: () => said,
    load: () => load.report(on),
  };
}
