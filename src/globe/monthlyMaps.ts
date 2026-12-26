/**
 * Maps a month each, painted as the month shown changes (#886, #590): their index loaded with
 * the layer, then each month's image, the last few kept so stepping back and forth costs
 * nothing, and the next few fetched ahead (#915). While a month's image loads, the one before
 * stays painted, so playing through the months does not flicker; where there is no map for the
 * month, nothing is.
 */

import type { LayerLoad } from '../state/activeLayers';
import type { LoadOnce } from '../state/loadOnce';
import { errorMessage } from '../util/errors';
import { loadImage } from '../util/loadImage';
import type { PackedMonth } from './packedMaps';

/** How many months' images are kept, unless a feature says fewer. */
const KEPT = 36;
/** How many months after the one shown are fetched ahead, so playing need not wait for them. */
const AHEAD = 3;

export interface MonthlyMapsContext<Index> {
  readonly folder: string;
  /** How many images are kept, for maps so large that a phone could not hold many. */
  readonly kept?: number;
  /** A provider may verify the packed image before passing it to the canvas. */
  readonly load?: (index: Index, file: string) => Promise<HTMLImageElement>;
  /**
   * The maps' index, fetched the first time the maps are shown: its feature reports its load on
   * the layer's chip (#762), and a failed load waits for Try again there.
   */
  readonly index: Pick<LoadOnce<Index>, 'value' | 'want'>;
  /** A month's file under `folder` (months since January of year 0), or null where none. */
  readonly file: (index: Index, at: number) => string | null;
  /** How a map is drawn: its bound, and its colours if not the sea's. */
  readonly look: (index: Index) => Omit<PackedMonth, 'image'>;
  /** What failed, in words: `the sea temperature map`. */
  readonly map: string;
  readonly paint: (packed: PackedMonth | null) => void;
  readonly notify: (message: string) => void;
  /**
   * Called once the month shown has loaded, after it is painted: what is said of the place in
   * "Why here?" reads the map, so it is said again (#1293).
   */
  readonly arrived?: () => void;
}

export interface MonthlyMaps<Index> {
  /** Paints the month (months since January of year 0), or nothing when `on` is false. */
  show(on: boolean, at: number): void;
  /** The maps' index once loaded, for the legend. */
  readonly index: () => Index | null;
  report(on: boolean): LayerLoad | null;
  /** The month's image last asked for, if it has loaded. */
  readonly current: () => PackedMonth | null;
}

// ERSST and OISST share one painter. An inactive series must never clear the
// other series' map, and a refresh of the same month must not repaint it.
function distinctPainter(draw: (packed: PackedMonth | null) => void) {
  let painted: PackedMonth | null = null;
  return (packed: PackedMonth | null): void => {
    if (packed === painted) return;
    painted = packed;
    draw(packed);
  };
}

function keep(
  kept: Map<string, PackedMonth>,
  most: number,
  file: string,
  packed: PackedMonth,
): void {
  kept.delete(file);
  kept.set(file, packed);
  for (const old of kept.keys()) {
    if (kept.size <= most) break;
    kept.delete(old);
  }
}

export function monthlyMaps<Index>(context: MonthlyMapsContext<Index>): MonthlyMaps<Index> {
  const kept = new Map<string, PackedMonth>();
  const loading = new Set<string>();
  let failed: string | null = null;
  let wanted: string | null = null;
  const paint = distinctPainter(context.paint);
  function fetchMonth(maps: Index, file: string): void {
    if (loading.has(file)) return;
    loading.add(file);
    // Depth can change while a prefetched image is in flight. Cache its original scale.
    const look = context.look(maps);
    const request = context.load?.(maps, file) ?? loadImage(context.folder + file);
    request.then(
      (image) => {
        loading.delete(file);
        const packed = { ...look, image };
        keep(kept, context.kept ?? KEPT, file, packed);
        if (wanted !== file) return;
        paint(packed);
        context.arrived?.();
      },
      (error: unknown) => {
        loading.delete(file);
        if (context.load) {
          // A failed prefetch must not interrupt the active month.
          if (file !== wanted) return;
          failed = file;
          paint(null);
          context.arrived?.();
        }
        context.notify(`Could not load ${context.map}: ${errorMessage(error)}`);
      },
    );
  }

  return {
    report(on) {
      if (!on || failed === null) return null;
      return {
        state: 'failed',
        retry: () => {
          failed = null;
          context.arrived?.();
        },
      };
    },
    show(on, at) {
      if (!on) {
        failed = null;
        wanted = null;
        paint(null);
        return;
      }
      const index = context.index.value();
      if (index === null) {
        context.index.want();
        return;
      }
      wanted = context.file(index, at);
      if (failed !== null && failed === wanted) return;
      failed = null;
      if (wanted === null) {
        paint(null);
        return;
      }
      const packed = kept.get(wanted);
      if (packed === undefined) fetchMonth(index, wanted);
      else paint(packed);
      for (let ahead = 1; ahead <= AHEAD; ahead += 1) {
        const next = context.file(index, at + ahead);
        if (next !== null && next !== wanted && !kept.has(next)) fetchMonth(index, next);
      }
    },
    index: () => context.index.value(),
    current: () => (wanted === null ? null : (kept.get(wanted) ?? null)),
  };
}
