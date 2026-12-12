/**
 * The Milky Way (layer `milkyWay`) on the feature contract (#380): in the years, our Galaxy face
 * on beside the globe, the Sun's place in it, and an arm picked by a tap. Nothing loads: the
 * arms are a handful of published numbers (`astro/milkyWay.ts`). Outside this folder, import
 * from here only (#487).
 */

import { feature } from '../feature';
import { galaxyPanel } from './galaxyPanel';

export const milkyWayFeature = feature({
  id: 'milkyWay',
  needs: [],
  watches: (state) => [state.layers, state.mode, state.ma],
  mount(context) {
    let picked: string | null = null;
    let shown: string | null | undefined;
    let on = false;
    const panel = context.globe.addLayer(
      galaxyPanel((arm) => {
        picked = arm;
        if (!on) return;
        shown = picked;
        panel.update({ picked });
      }),
    );
    return {
      show(state) {
        on = state.layers.has('milkyWay') && state.mode === 'globe' && state.ma === null;
        const now = on ? picked : undefined;
        if (now === shown) return;
        shown = now;
        panel.update(on ? { picked } : null);
      },
    };
  },
});
