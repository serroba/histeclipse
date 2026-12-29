/** Repaint the visible height tiles together so a shore can cross a tile boundary. */
import { CanvasTexture, SRGBColorSpace } from 'three';
import type { ReliefTiles } from '../data/reliefTiles';
import type { TilePatch } from './earthTiles';
import type { TileKey } from './tileGrid';

export interface ReliefPatch {
  readonly key: TileKey;
  readonly image: HTMLImageElement;
  readonly grid: ReliefTiles;
  /** Includes the border. The shader crops it at the tile edge. */
  readonly canvas: HTMLCanvasElement;
}

export type ReliefPainter = (patches: readonly ReliefPatch[]) => ReadonlySet<HTMLCanvasElement>;

function paintedPatch(tile: TilePatch, grid: ReliefTiles) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = grid.tileSize + 2 * grid.border;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return {
    patch: { key: tile.key, image: tile.image, canvas, grid },
    show(changed: boolean) {
      if (!changed && tile.uniforms['overlayMap']) return;
      texture.needsUpdate = true;
      tile.uniforms['overlayMap'] = { value: texture };
      tile.uniforms['overlayInset'] = { value: grid.border / canvas.width };
    },
    release() {
      // The same patch can return to showing ice-age relief, with the world's overlay.
      Reflect.deleteProperty(tile.uniforms, 'overlayMap');
      Reflect.deleteProperty(tile.uniforms, 'overlayInset');
      texture.dispose();
    },
  };
}

/** Keep painted textures only while visible. Fading a tile or moving within it costs no repaint. */
export function reliefPaint(): (
  grid: ReliefTiles,
  visible: readonly TilePatch[],
  paint?: ReliefPainter,
) => void {
  const shown = new Map<TilePatch, ReturnType<typeof paintedPatch>>();
  let previous: ReliefPainter | undefined;
  return (grid, visible, paint) => {
    let changed = previous !== paint;
    previous = paint;
    for (const [tile, entry] of shown) {
      if (paint && visible.includes(tile)) continue;
      entry.release();
      entry.patch.canvas.width = entry.patch.canvas.height = 0;
      shown.delete(tile);
      changed = true;
    }
    if (!paint) return;
    for (const tile of visible) {
      if (shown.has(tile)) continue;
      shown.set(tile, paintedPatch(tile, grid));
      changed = true;
    }
    if (!changed || !shown.size) return;
    try {
      const changedCanvases = paint([...shown.values()].map(({ patch }) => patch));
      for (const entry of shown.values()) {
        entry.show(changedCanvases.has(entry.patch.canvas));
      }
    } catch (error) {
      // A canvas readback can fail. Keep the world map until the view or the level changes.
      for (const entry of shown.values()) entry.release();
      console.warn('Could not paint close-up terrain', error);
    }
  };
}
