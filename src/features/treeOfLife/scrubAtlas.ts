import { MAP_STEP_MA } from './reliefTransition';

// paleodem.write_scrub_atlas packs the 109 shaded reconstructions in age order.
// Each frame already spans the world edge to edge, without the outer half nodes.
const COLUMNS = 11;
const WIDTH = 368;
export const SCRUB_TILE_HEIGHT = 184;

export function scrubAtlas(
  floorUrl: (ma: number) => string,
  maps: (url: string) => Promise<HTMLCanvasElement>,
  changed: () => void,
): {
  load(): void;
  sheet(): HTMLImageElement | null | undefined;
  at(ma: number): HTMLImageElement | Promise<HTMLCanvasElement> | undefined;
  reset(): void;
} {
  let request: HTMLImageElement | undefined;
  let ready: HTMLImageElement | null | undefined;
  function load() {
    if (request) return;
    const image = new Image();
    request = image;
    image.decoding = 'async';
    image.src = floorUrl(0).replace(/0\.webp$/, 'scrub.webp');
    function finish(decoded: boolean) {
      if (request !== image) return;
      ready =
        decoded &&
        image.naturalWidth === COLUMNS * WIDTH &&
        image.naturalHeight === 10 * SCRUB_TILE_HEIGHT
          ? image
          : null;
      changed();
    }
    void image.decode().then(
      () => {
        finish(true);
      },
      () => {
        finish(false);
      },
    );
  }
  return {
    load,
    sheet: () => ready,
    // Until the sheet resolves, keep only the latest requested interval. If
    // it fails, use the individual elevation grids as before.
    at: (ma: number) => (ready === null ? maps(floorUrl(ma)) : ready),
    reset() {
      request = ready = undefined;
    },
  };
}

export function drawScrubFrame(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement | HTMLImageElement,
  ma: number,
  width: number,
  height: number,
): void {
  if (image instanceof HTMLCanvasElement) {
    ctx.drawImage(image, 0.5, 0.5, image.width - 1, image.height - 1, 0, 0, width, height);
  } else {
    const index = ma / MAP_STEP_MA;
    const x = (index % COLUMNS) * WIDTH;
    const y = Math.floor(index / COLUMNS) * SCRUB_TILE_HEIGHT;
    ctx.drawImage(image, x, y, WIDTH, SCRUB_TILE_HEIGHT, 0, 0, width, height);
  }
}
