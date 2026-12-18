import { mapDetail } from './lineageDetail';
import { reliefCache } from './lineageRelief';
import { terrainPainter } from './lineageWorld';
import { reliefTransition, terrainGrids } from './reliefTransition';
import { scrubTerrain, type ScrubDisplay } from './scrubTerrain';
import { scrubAtlas } from './scrubAtlas';

// The CSS canvas is a complete 2:1 world even when only a strip is on screen.
// Match the native 3,601 by 1,801 nodes (3,600 by 1,800 cells) at rest.
const MAX_HEIGHT = 1800;
const flat = { flat: 1, longitude: 0 };

function displaySize(canvas: HTMLCanvasElement, resize: () => void) {
  const observer = new ResizeObserver(resize);
  let display: MediaQueryList | undefined;
  function watch() {
    display = window.matchMedia('(resolution: ' + String(window.devicePixelRatio) + 'dppx)');
    display.addEventListener('change', watch, { once: true });
    resize();
  }
  return {
    start() {
      if (display) return;
      observer.observe(canvas);
      watch();
    },
    reset() {
      observer.disconnect();
      display?.removeEventListener('change', watch);
      display = undefined;
    },
  };
}

function wallpaperScrub(
  canvas: HTMLCanvasElement,
  floorUrl: (ma: number) => string,
  maps: ReturnType<typeof reliefCache>,
  grids: ReturnType<typeof terrainGrids>,
  detail: ReturnType<typeof mapDetail>,
  preview: ScrubDisplay,
) {
  const atlas = scrubAtlas(floorUrl, maps, () => {
    scrub.refresh();
  });
  let anchor: { ma: number; grid: HTMLCanvasElement } | undefined;
  const scrub = scrubTerrain(
    canvas,
    (ma) => (anchor?.ma === ma ? anchor.grid : atlas.at(ma)),
    () => {
      // Keep the detailed starting grid as one end of the first blend.
      const grid = grids.current();
      anchor = grid ? { ma: Number(canvas.dataset['terrainMa']), grid } : undefined;
      detail.reset();
      grids.reset(true);
    },
    (ma) => {
      anchor = undefined;
      grids.load(ma);
    },
    preview,
  );
  return {
    show(ma: number) {
      if (!scrub.seek(ma)) grids.load(ma);
      atlas.load();
    },
    reset() {
      scrub.reset();
      atlas.reset();
      anchor = undefined;
    },
  };
}

/** Feed the same dated PALEOMAP grids as the atlas to a stationary flat map.
 * The owner positions this surface and draws the tree and sites separately. */
export function createWallpaperTerrain(
  canvas: HTMLCanvasElement,
  floorUrl: (ma: number) => string,
  onStatus: (status: 'ready' | 'failed') => void,
): { show: (ma: number) => void; reset: () => void } {
  const ctx = canvas.getContext('2d');
  const terrain = terrainPainter();
  const blend = reliefTransition(canvas, draw);
  const detail = mapDetail(canvas, floorUrl, blend, draw);
  const maps = reliefCache();
  const grids = terrainGrids(canvas, floorUrl, loaded, blend, maps);
  let previewVisible = false;
  let height = 0;
  let painted: HTMLCanvasElement | null = null;
  const scrub = wallpaperScrub(canvas, floorUrl, maps, grids, detail, {
    // Returning to the start of a drag can replace a small tile with a detailed grid.
    height: () => height || canvas.height,
    painted() {
      if (!previewVisible && !painted) onStatus('ready');
      previewVisible = true;
    },
  });
  const display = displaySize(canvas, resize);

  function draw() {
    const image = grids.current();
    if (!ctx || !image || !height) return;
    if (canvas.height !== height || canvas.width !== 2 * height) {
      canvas.width = 2 * height;
      canvas.height = height;
    }
    terrain(ctx, image, flat, canvas.width, height, detail.read(flat));
    blend.composite(ctx, String(height));
    if (image !== painted) {
      painted = image;
      onStatus('ready');
    }
  }
  function resize() {
    const ratio = Math.max(window.devicePixelRatio, canvas.clientHeight >= 600 ? 1.5 : 1);
    const next = Math.min(MAX_HEIGHT, Math.round(canvas.clientHeight * ratio));
    if (next === height) return;
    height = next;
    draw();
  }
  function reset() {
    scrub.reset();
    previewVisible = false;
    display.reset();
    painted = null;
    height = 0;
    detail.reset();
    grids.reset();
  }
  function loaded() {
    if (grids.current()) {
      // Start the fade when the replacement arrives, even on a slow connection.
      if (previewVisible) blend.capture(String(height));
      previewVisible = false;
      draw();
    } else {
      reset();
      onStatus('failed');
    }
  }
  return {
    show(ma) {
      if (!ctx) {
        onStatus('failed');
        return;
      }
      display.start();
      scrub.show(ma);
    },
    reset,
  };
}
