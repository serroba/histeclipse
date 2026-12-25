/**
 * The largest mines' outlines (#2078): the squares in view close up, each fetched the first time
 * a reader comes to it, and drawn by `outlineLayer.ts`.
 */

import { openMineOutlines, type MineOutlines, type MineSquare } from '../../../data/mineOutlines';
import { loadOnce, type LoadOnce } from '../../../state/loadOnce';
import type { FeatureContext } from '../../feature';
import { outlineLayer } from './outlineLayer';

interface OutlinesShown {
  /** Show these squares once `over` steps of years are; none from afar, or before the first. */
  show(squares: readonly string[], over: number): void;
  /** What the squares in view are waiting for. */
  loads(): readonly LoadOnce<unknown>[];
}

export function mineOutlines(context: FeatureContext): OutlinesShown {
  const what = 'the mines’ outlines';
  const layer = context.globe.addLayer(outlineLayer);
  const release = loadOnce({ fetch: () => openMineOutlines(context.fetchJson), what, context });
  const files = new Map<string, LoadOnce<MineSquare>>();
  let loads: readonly LoadOnce<unknown>[] = [];

  function file(open: MineOutlines, square: string): LoadOnce<MineSquare> {
    const load = files.get(square) ?? loadOnce({ fetch: () => open.read(square), what, context });
    files.set(square, load);
    load.want();
    return load;
  }

  return {
    show(squares, over) {
      if (squares.length === 0 || over === 0) {
        loads = [];
        layer.update(null);
        return;
      }
      release.want();
      const open = release.value();
      const wanted =
        open === null
          ? []
          : squares.filter((each) => open.has(each)).map((each) => file(open, each));
      loads = [release, ...wanted];
      layer.update({ squares: wanted.flatMap((load) => load.value() ?? []), over });
    },
    loads: () => loads,
  };
}
