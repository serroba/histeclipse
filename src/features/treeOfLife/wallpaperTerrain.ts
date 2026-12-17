import { mapDetail } from './lineageDetail';
import { reliefCache } from './lineageRelief';
import { terrainPainter } from './lineageWorld';
import { reliefTransition, terrainGrids } from './reliefTransition';

// The CSS canvas is a complete 2:1 world even when only a strip is on screen.
// Limit each of the terrain and blend buffers to about 16 MiB on dense displays.
const MAX_HEIGHT = 1440;
const flat = { flat: 1, longitude: 0 };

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
  const grids = terrainGrids(canvas, floorUrl, loaded, blend, reliefCache());
  const observer = new ResizeObserver(resize);
  let display: MediaQueryList | undefined;
  let height = 0;
  let painted: HTMLCanvasElement | null = null;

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
    const next = Math.min(MAX_HEIGHT, Math.round(canvas.clientHeight * window.devicePixelRatio));
    if (next === height) return;
    height = next;
    draw();
  }
  function watchDisplay() {
    display = window.matchMedia('(resolution: ' + String(window.devicePixelRatio) + 'dppx)');
    display.addEventListener('change', watchDisplay, { once: true });
    resize();
  }
  function reset() {
    observer.disconnect();
    display?.removeEventListener('change', watchDisplay);
    display = undefined;
    painted = null;
    height = 0;
    detail.reset();
    grids.reset();
  }
  function loaded() {
    if (grids.current()) draw();
    else {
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
      if (!display) {
        observer.observe(canvas);
        watchDisplay();
      }
      grids.load(ma);
    },
    reset,
  };
}
