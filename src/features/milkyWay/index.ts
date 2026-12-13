/**
 * The Milky Way (layer `milkyWay`) on the feature contract (#380): our Galaxy face on beside the
 * globe, the Sun's place in it, and an arm picked by a tap; in deep time, where the Sun was on its
 * orbit round the centre then. And, whether the layer is on or not, the Galaxy in 3D out in the
 * globe's own space (`galaxyLayer.ts`), reached by zooming out past the Solar System, turning
 * with deep time. Nothing loads: the Galaxy is a handful of published numbers
 * (`astro/milkyWay.ts`, `astro/galaxyModel.ts`). Outside this folder, import from here only
 * (#487).
 */

import { sunPositionJ2000 } from '../../astro/precession';
import type { JulianDay } from '../../time/julianDay';
import { formatMa } from '../../time/format';
import type { ViewState } from '../../state/viewState';
import { feature } from '../feature';
import { galaxyLayer } from './galaxyLayer';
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
    const galaxy = context.globe.addLayer(galaxyLayer);
    return {
      show(state, jdTT) {
        last = state;
        // The panel itself draws again only when what it shows changes.
        panel.update(viewOf(state));
        // The Galaxy in space: on the globe, at the moment shown, deep time's or today's.
        galaxy.update(
          state.mode === 'globe'
            ? { ma: state.ma ?? 0, sunKm: sunPositionJ2000(jdTT as JulianDay) }
            : null,
        );
      },
    };
  },
});
