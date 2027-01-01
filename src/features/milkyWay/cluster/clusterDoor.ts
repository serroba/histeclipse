/**
 * The way in to Omega Centauri (`clusterView.ts`), which loads on the first visit: most readers
 * never go there.
 */

import { OMEGA_CENTAURI } from '../../../astro/blackHoleNames';
import type { ViewState } from '../../../state/viewState';
import type { FeatureContext } from '../../feature';
import type { ClusterView } from './clusterView';
import { CLUSTER_WAY_IN, clusterStop } from './clusterWayIn';

type Triple = readonly [number, number, number];

/** Whether the view is of the cluster, and not of the small black hole in it or another time. */
export function clusterOn(state: ViewState): boolean {
  return (
    state.galactic === OMEGA_CENTAURI.key &&
    state.hole === null &&
    state.mode === 'globe' &&
    state.view === 'free' &&
    (state.ma ?? 0) === 0
  );
}

export interface ClusterDoor {
  show(state: ViewState, sunKm: Triple): void;
  /** Glide to its innermost stop. */
  readonly goIn: () => void;
}

export function clusterDoor(context: FeatureContext<'camera'>, smallHole: () => void): ClusterDoor {
  let view: ClusterView | null = null;
  let asked = false;
  /** Where the Sun is while the cluster is gone to. */
  let at: Triple | null = null;
  function open(): void {
    if (asked) return;
    asked = true;
    import('./clusterView')
      .then(({ clusterView }) => {
        view = clusterView(context, smallHole);
        view.show(at);
      })
      .catch(() => {
        // Asked for again at the next visit.
        asked = false;
        context.notify('Omega Centauri’s stars could not load. Check your connection.');
      });
  }
  return {
    show(state, sunKm) {
      const was = at;
      at = clusterOn(state) ? sunKm : null;
      if (at !== null && was === null) open();
      view?.show(at);
    },
    goIn() {
      const inmost = CLUSTER_WAY_IN.at(-1);
      if (inmost) context.camera.zoomTo(clusterStop(inmost));
    },
  };
}
