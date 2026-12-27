/**
 * The plan's areas on the globe (#2060): their file, fetched when London's row is first opened or
 * the place is beside them, and drawn once the camera is over the Thames. The panel holds the
 * way there (`thamesWhere.ts`).
 */

import { loadThamesAreas, type ThamesArea, type ThamesAreas } from '../../data/thamesAreas';
import { loadOnce } from '../../state/loadOnce';
import type { GlobeCamera, ViewState } from '../../state/viewState';
import type { FeatureContext } from '../feature';
import type { Asked } from './planArea';
import { thamesLayer } from './thamesLayer';
import { STEPS } from './thamesModel';
import { besideThames, overThames } from './overThames';

/** What the panel's row asks for. */
export interface ThamesAsks {
  /** The row was opened or shut. */
  readonly opened: (open: boolean) => void;
  /** Fly there: over one area, if given, whose name then has room before the others'. */
  readonly go: (camera: GlobeCamera, area?: ThamesArea) => void;
}

export interface ThamesFile {
  readonly plan: ThamesAreas | null;
  readonly failed: boolean;
}

export function thamesGlobe(context: FeatureContext<'camera'>): {
  readonly asks: ThamesAsks;
  /**
   * Draw the areas for the view, if the page they are told on is; whether they are on the globe.
   * An area a tap asked about (#2398) is named at the pin.
   */
  readonly show: (state: ViewState, told: boolean, asked?: Asked | null) => boolean;
  readonly file: () => ThamesFile;
} {
  const layer = context.globe.addLayer(thamesLayer);
  const areas = loadOnce({
    fetch: () => loadThamesAreas(context.base, context.fetchJson),
    what: 'the areas of London’s plan',
    context,
    retryInNotice: true,
  });
  let open = false;
  let first: ThamesArea | null = null;
  return {
    asks: {
      opened(now) {
        if (now === open) return;
        open = now;
        context.refresh();
      },
      go(camera, area) {
        first = area ?? null;
        context.refresh();
        context.camera.setCamera(camera);
      },
    },
    show(state, told, asked = null) {
      // The row is open, or the plan is followed on the estuary (#2395).
      const wanted = told && (open || state.planStep !== null);
      // A place beside the areas offers the plan with them as the card's picture (#2394).
      if (wanted || (told && besideThames(state.location ?? state.camera.target))) areas.want();
      const plan = wanted && overThames(state) ? areas.value() : null;
      // The step followed says which areas stand out, and what the barrier's mark says (#2396).
      const step = state.planStep === null ? null : (STEPS[state.planStep] ?? null);
      layer.update(plan && { plan, first, step, asked });
      return plan !== null;
    },
    file: () => ({ plan: areas.value(), failed: areas.status() === 'failed' }),
  };
}
