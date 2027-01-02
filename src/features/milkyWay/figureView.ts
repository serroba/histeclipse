/**
 * A constellation's figure in 3D, among its stars (the sky view’s names lead here): found by the
 * view's culture and figure id, drawn by `figureLayer.ts`, and explored from Earth to a side view,
 * where it is told of in the corner (`told/`).
 * The stars' depths and the figures' files are fetched once each,
 * the first time a figure is wanted.
 */

import type { JulianDay } from '../../time/julianDay';
import { gaiaSample } from './gaiaSample';
import { loadStarNames } from '../../data/starNames';
import type { Matrix3 } from '../../astro/matrix';
import { depthTable, loadFigureDepths, type DepthTable } from '../../data/figureDepths';
import { loadSky, type Sky } from '../../data/sky';
import { loadCultureIndex, type CultureIndex, type SkyCulture } from '../../data/skyCultures';
import type { GlobeCamera, ViewState } from '../../state/viewState';
import type { Fetch } from '../../util/fetchJson';
import type { FeatureContext } from '../feature';
import { figureCard, type FigureGoes } from './figureCard';
import type { FigureExplorer } from './figureExplorer';
import { cultureFigure, modernFigure, vantage, type FigureInSpace } from './figureInSpace';
import type { StarFile } from './starFile';
import { figureLayer } from './figureLayer';
import { figureTeller } from './told/figureTeller';

type Triple = readonly [number, number, number];

/** The figure a view shows in 3D, by the end of its id: on the globe, today; null for none. */
function figureOf(state: ViewState): string | null {
  return state.mode === 'globe' && (state.ma ?? 0) === 0 ? state.constellation : null;
}

/**
 * Finds a figure in 3D, by culture and id: the modern figures from the sky's own file, the others
 * from their culture's; null if it, or a file, cannot be had.
 */
function figureSource(
  base: string,
  fetchJson: Fetch,
): (culture: SkyCulture, id: string) => Promise<FigureInSpace | null> {
  let depths: Promise<DepthTable> | null = null;
  let sky: Promise<Sky> | null = null;
  const cultures = new Map<SkyCulture, Promise<CultureIndex>>();
  return async (culture, id) => {
    try {
      const table = await (depths ??= loadFigureDepths(
        `${base}data/figure-depths.json`,
        fetchJson,
      ).then(depthTable));
      if (culture === 'modern') {
        return modernFigure(await (sky ??= loadSky(`${base}data/sky.json`, fetchJson)), id, table);
      }
      let file = cultures.get(culture);
      if (file === undefined) {
        file = loadCultureIndex(`${base}skycultures/${culture}/index.json`, fetchJson);
        cultures.set(culture, file);
      }
      return cultureFigure(await file, id, table);
    } catch {
      return null;
    }
  };
}

/** The figure's part of the feature: shown each moment, and told of beside it. */
export interface FigureView {
  /** Show the view's figure, if any. */
  show(state: ViewState, sunKm: Triple, jdTT: JulianDay): void;
  /** Its name tapped: round to see it from beside it again. */
  pick(): void;
}

function skyReturn(context: FeatureContext<'cards' | 'camera'>) {
  return () => {
    context.change((state) => ({ ...state, mode: 'sky', constellation: null }));
  };
}

/** The steps from a figure: round it, back to the sky, or put away. */
function figureGoes(
  context: FeatureContext<'cards' | 'camera'>,
  fly: (camera: (turned: Matrix3) => GlobeCamera) => () => void,
  shown: FigureInSpace,
): FigureGoes {
  return {
    beside: fly(() => vantage(shown)),
    sky: skyReturn(context),
    close: () => {
      context.change((state) => ({ ...state, constellation: null }));
    },
  };
}

export function figureView(
  context: FeatureContext<'cards' | 'camera'>,
  fly: (camera: (turned: Matrix3) => GlobeCamera) => () => void,
  /** Told of the figure in view, once found, and of none. */
  inView: (figure: FigureInSpace | null) => void,
  load: StarFile['stars'],
): FigureView {
  const shape = context.globe.addLayer(figureLayer);
  const teller = figureTeller(context);
  const find = figureSource(context.base, context.fetchJson);
  let figure: FigureInSpace | null = null;
  let open: FigureExplorer | undefined;
  /** One on its way out, over the sky it goes back to. */
  let leaving: FigureExplorer | undefined;
  let wanted: { key: string | null } = { key: null };
  const sky = skyReturn(context);
  return {
    show(state, sunKm, jdTT) {
      const id = figureOf(state);
      const key = id === null ? null : state.culture + ':' + id;
      if (key === wanted.key && (figure || state.exo === null)) {
        if (figure) shape.update({ figure, sunKm });
        return;
      }
      leaving?.close();
      leaving = state.mode === 'sky' ? open : undefined;
      if (leaving) leaving.leave();
      else open?.close();
      open = undefined;
      figure = null;
      wanted = { key: null };
      inView(null);
      shape.update(null);
      teller.tell(null);
      // On a link straight to a star, wait for its modal to close.
      if (id === null || key === null || state.exo !== null) return;
      const request = { key };
      wanted = request;
      void Promise.all([
        find(state.culture, id),
        import('./figureExplorer'),
        loadStarNames(context.base + 'data/star-names.json', context.fetchJson).catch(() => null),
      ])
        .then(([found, { exploreFigure }, names]) => {
          if (wanted !== request) return;
          if (!found) {
            sky();
            context.notify(
              'No figure ' + id + ' to show in 3D. Two connected stars with distances are needed.',
            );
            return;
          }
          figure = found;
          inView(found);
          shape.update({ figure: found, sunKm });
          const go = figureGoes(context, fly, found);
          open = exploreFigure(found, state, jdTT, names, {
            load,
            request: context.fetchJson,
            gaia: () => gaiaSample(context.fetchJson),
            sky,
            beside: () => {
              open = undefined;
              go.beside();
              teller.tell({ key, figure: found, told: figureCard(found, go) });
            },
            visit: (exo) => {
              context.change((current) => ({ ...current, exo }));
            },
          });
        })
        .catch(() => {
          if (wanted === request) {
            sky();
            context.notify('Could not load the constellation viewer.');
          }
        });
    },
    pick() {
      if (figure !== null && open === undefined) figureGoes(context, fly, figure).beside();
    },
  };
}
