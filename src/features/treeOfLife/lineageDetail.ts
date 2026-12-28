import type { Camera } from './lineageWorld';
import type { reliefTransition } from './reliefTransition';

/** Keep a single original-resolution PALEOMAP frame for the magnified map.
 * The small grids continue to drive scrubbing, projection changes and playback. */
export function mapDetail(
  canvas: HTMLCanvasElement,
  floorUrl: (ma: number) => string,
  blend: Pick<ReturnType<typeof reliefTransition>, 'capture'>,
  refresh: () => void,
): { read: (camera: Camera) => HTMLImageElement | undefined; reset: () => void } {
  let age: string | undefined;
  let ready: HTMLImageElement | undefined;
  let timer = 0;
  let generation = 0;
  function reset() {
    ++generation;
    clearTimeout(timer);
    age = undefined;
    ready = undefined;
    delete canvas.dataset['detailGrid'];
  }
  function request(step: string) {
    age = step;
    const token = ++generation;
    timer = window.setTimeout(() => {
      const image = new Image();
      image.decoding = 'async';
      image.src = floorUrl(Number(step)).replace(/[^/]+\.webp$/, 'native/' + step + '.webp');
      void image.decode().then(
        () => {
          if (
            token !== generation ||
            canvas.dataset['terrainMa'] !== step ||
            canvas.hasAttribute('aria-busy')
          )
            return;
          blend.capture();
          ready = image;
          canvas.dataset['detailGrid'] =
            String(image.naturalWidth) + '×' + String(image.naturalHeight);
          refresh();
        },
        () => {
          /* The overview remains usable offline. */
        },
      );
    }, 220);
  }
  return {
    reset,
    read(camera) {
      const step = canvas.dataset['terrainMa'];
      const pixels = detailPixels(camera, canvas);
      if (age !== undefined && age !== step) reset();
      if ((camera.flat !== 1 && camera.flat !== 0) || pixels < 1800 || step === undefined) {
        if (age !== undefined && !ready) reset();
        return undefined;
      }
      if (canvas.hasAttribute('aria-busy')) {
        if (!ready) reset();
        return ready;
      }
      if (age === undefined) request(step);
      return ready;
    },
  };
}

function detailPixels(camera: Camera, canvas: HTMLCanvasElement) {
  const zoom = camera.flat === 0 ? (camera.zoom ?? 1) * 1.45 : (camera.crop?.zoom ?? 1);
  return Math.max(canvas.width, 2 * canvas.height) * zoom;
}
