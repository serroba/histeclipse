/**
 * A constellation's figure in 3D, among its stars (the sky view’s names lead here): found by the
 * view's culture and figure id, drawn by `figureLayer.ts`, and, when a new one is asked for,
 * flown to and its card opened. The stars' depths and the figures' files are fetched once each,
 * the first time a figure is wanted.
 */

import type { Matrix3 } from '../../astro/matrix';
import { depthTable, loadFigureDepths, type DepthTable } from '../../data/figureDepths';
import { loadSky, type Sky } from '../../data/sky';
import { loadCultureIndex, type CultureIndex, type SkyCulture } from '../../data/skyCultures';
import type { GlobeCamera, ViewState } from '../../state/viewState';
import type { Fetch } from '../../util/fetchJson';
import type { FeatureContext } from '../feature';
import { figureCard, type FigureGoes } from './figureCard';
import { cultureFigure, modernFigure, vantage, type FigureInSpace } from './figureInSpace';
import { figureLayer } from './figureLayer';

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

/** The figure's part of the feature: shown each moment, its card on a tap of its name. */
export interface FigureView {
  /** Show the view's figure, if any; `first` for the page's first view, which is not flown to. */
  show(state: ViewState, sunKm: Triple, first: boolean): void;
  /** Its name tapped: its card again. */
  pick(): void;
}

export function figureView(
  context: FeatureContext<'cards' | 'camera'>,
  fly: (camera: (turned: Matrix3) => GlobeCamera) => () => void,
  /** Told of the figure in view, once found, and of none. */
  inView: (figure: FigureInSpace | null) => void,
): FigureView {
  const shape = context.globe.addLayer(figureLayer);
  const find = figureSource(context.base, context.fetchJson);
  // The figure in view, once found; the one last flown to; and the view's own, now.
  let figure: { readonly key: string; readonly shown: FigureInSpace } | null = null;
  let flownTo: string | null = null;
  let wanted: string | null = null;
  const goes = (shown: FigureInSpace): FigureGoes => ({
    beside: fly(() => vantage(shown)),
    sky: () => {
      context.change((state) => ({ ...state, mode: 'sky', constellation: null }));
    },
    close: () => {
      context.change((state) => ({ ...state, constellation: null }));
    },
  });
  return {
    show(state, sunKm, first) {
      const id = figureOf(state);
      if (id === null) {
        wanted = null;
        figure = null;
        inView(null);
        shape.update(null);
        return;
      }
      const key = `${state.culture}:${id}`;
      wanted = key;
      if (figure?.key === key) {
        shape.update({ figure: figure.shown, sunKm });
        return;
      }
      void find(state.culture, id).then((found) => {
        // Gone, or another asked for, meanwhile.
        if (wanted !== key) return;
        if (found === null) {
          context.notify(`No figure ${id} to show in 3D`);
          return;
        }
        figure = { key, shown: found };
        inView(found);
        shape.update({ figure: found, sunKm });
        if (flownTo === key) return;
        flownTo = key;
        // The figure a page opens with is where its link put the camera; later ones are flown to.
        if (first) return;
        goes(found).beside();
        context.cards.show(figureCard(found, goes(found)));
      });
    },
    pick() {
      if (figure !== null) context.cards.show(figureCard(figure.shown, goes(figure.shown)));
    },
  };
}
