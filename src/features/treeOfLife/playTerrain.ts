import type { Camera } from './lineageWorld';
import { terrainPainter } from './lineageWorld';
import { MAP_REACH_MA, MAP_STEP_MA } from './reliefTransition';
import { drawScrubFrame, SCRUB_TILE_HEIGHT } from './scrubAtlas';

// Warm just one future age. Lock in the best available grid on first use
// so a late download never changes sharpness halfway through a blend.
function playSource(
  sheet: HTMLImageElement,
  fetchGrid: (ma: number) => Promise<HTMLCanvasElement>,
  initial: ReadyGrid,
) {
  let ready = initial;
  let pending = false;
  let requested = -1;
  return {
    prepare(ma: number) {
      if (ma < 0 || requested === ma || pending) return;
      requested = ma;
      pending = true;
      void fetchGrid(ma).then(
        (grid) => {
          ready = { ma, grid };
          pending = false;
        },
        () => {
          pending = false;
        },
      );
    },
    read(ma: number) {
      if (ready.ma === ma && ready.grid) return ready.grid;
      const tile = document.createElement('canvas');
      tile.width = 2 * SCRUB_TILE_HEIGHT;
      tile.height = SCRUB_TILE_HEIGHT;
      const ctx = tile.getContext('2d');
      if (!ctx) return;
      drawScrubFrame(ctx, sheet, ma, tile.width, tile.height);
      return tile;
    },
  };
}

interface ReadyGrid {
  ma: number;
  grid: HTMLCanvasElement | null;
}

// Keep the two neighbouring views, including their atmosphere, separate from
// the fossil markers. A steady camera only needs one new projection per 5 Myr.
function projectedTile(source: ReturnType<typeof playSource>) {
  const surface = document.createElement('canvas');
  const pen = surface.getContext('2d');
  const paint = terrainPainter(155000);
  let grid: HTMLCanvasElement | undefined;
  let age = -1;
  let view = '';
  return (ma: number, camera: Camera, key: string, w: number, h: number) => {
    if (!pen || !w || !h) return;
    if (age !== ma || !grid) {
      grid = source.read(ma);
      if (!grid) return;
      age = ma;
      view = '';
    }
    if (view !== key) {
      const scale = Math.min(1, 520 / w, 520 / h);
      const width = Math.round(w * scale),
        height = Math.round(h * scale);
      if (surface.width !== width || surface.height !== height) {
        surface.width = width;
        surface.height = height;
      }
      pen.setTransform(width / w, 0, 0, height / h, 0, 0);
      paint(pen, grid, camera, w, h);
      view = key;
    }
    return surface;
  };
}

export function playbackTerrain(
  sheet: HTMLImageElement,
  camera: Camera,
  fetchGrid: (ma: number) => Promise<HTMLCanvasElement>,
  initial: ReadyGrid,
): (ctx: CanvasRenderingContext2D, ma: number, key: string, width: number, height: number) => void {
  const source = playSource(sheet, fetchGrid, initial);
  const even = projectedTile(source),
    odd = projectedTile(source);
  return (
    ctx: CanvasRenderingContext2D,
    ma: number,
    key: string,
    width: number,
    height: number,
  ) => {
    const step = Math.min(MAP_REACH_MA, Math.max(0, ma)) / MAP_STEP_MA;
    const first = Math.floor(step);
    const a = first % 2 === 0 ? even : odd;
    const b = first % 2 === 0 ? odd : even;
    const younger = a(first * MAP_STEP_MA, camera, key, width, height);
    if (!younger) return;
    ctx.imageSmoothingQuality = 'low';
    ctx.drawImage(younger, 0, 0, width, height);
    if (step !== first) {
      const older = b((first + 1) * MAP_STEP_MA, camera, key, width, height);
      if (!older) return;
      ctx.globalAlpha = step - first;
      ctx.drawImage(older, 0, 0, width, height);
      ctx.globalAlpha = 1;
    }
    source.prepare((first - 1) * MAP_STEP_MA);
    ctx.canvas.dataset['terrainMa'] = String(Math.round(step) * MAP_STEP_MA);
  };
}
