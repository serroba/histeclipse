/**
 * The Milky Way (layer `milkyWay`) on the feature contract (#380): our Galaxy face on beside the
 * globe, the Sun's place in it, and an arm picked by a tap; in deep time, where the Sun was on its
 * orbit round the centre then. Nothing loads: the
 * arms are a handful of published numbers (`astro/milkyWay.ts`). Outside this folder, import
 * from here only (#487).
 */

import { formatMa } from '../../time/format';
import type { ViewState } from '../../state/viewState';
import { feature } from '../feature';
import { galaxyPanel } from './galaxyPanel';

export const milkyWayFeature = feature({
  id: 'milkyWay',
  needs: [],
  watches: (state) => [state.layers, state.mode, state.ma],
  mount(context) {
    let picked: string | null = null;
    let last: ViewState | null = null;
    const viewOf = (state: ViewState) => {
      const on = state.layers.has('milkyWay') && state.mode === 'globe';
      if (!on) return null;
      const { ma } = state;
      return { picked, past: ma === null || ma === 0 ? null : { ma, when: formatMa(ma) } };
    };
    const panel = context.globe.addLayer(
      galaxyPanel((arm) => {
        picked = arm;
        if (last !== null) panel.update(viewOf(last));
      }),
    );
    return {
      show(state) {
        last = state;
        // The panel itself draws again only when what it shows changes.
        panel.update(viewOf(state));
      },
    };
  },
});
