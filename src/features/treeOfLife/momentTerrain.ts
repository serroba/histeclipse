import { terrainPainter, type Camera } from './lineageWorld';
import { reliefTransition, terrainGrids } from './reliefTransition';
import { playbackTerrain } from './playTerrain';
import { scrubAtlas } from './scrubAtlas';
import { mapDetail } from './lineageDetail';
import { reliefCache } from './lineageRelief';

export function momentTerrain(
  canvas: HTMLCanvasElement,
  floorUrl: (ma: number) => string,
  camera: Camera,
  refresh: () => void,
): {
  load(ma: number, playing?: boolean): void;
  reset(): void;
  active(): boolean;
  draw(
    context: CanvasRenderingContext2D,
    ma: number,
    size: string,
    width: number,
    height: number,
  ): void;
} {
  const terrain = terrainPainter();
  const blend = reliefTransition(canvas, refresh);
  const detail = mapDetail(canvas, floorUrl, blend, refresh);
  const maps = reliefCache();
  const atlas = scrubAtlas(floorUrl, maps, () => undefined);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let preview: ReturnType<typeof playbackTerrain> | undefined;
  const grids = terrainGrids(
    canvas,
    floorUrl,
    () => {
      if (preview) {
        // Fade from the last projected frame only once the paused grid is ready.
        blend.capture();
        preview = undefined;
        delete canvas.dataset['playback'];
      }
      refresh();
    },
    blend,
    maps,
  );
  return {
    load(ma: number, playing = false) {
      if (playing && !reduce.matches) {
        atlas.load();
        const sheet = atlas.sheet();
        if (sheet) {
          if (!preview || canvas.hasAttribute('aria-busy')) {
            detail.reset();
            preview ??= playbackTerrain(sheet, camera, (age) => maps(floorUrl(age)), {
              ma: Number(canvas.dataset['terrainMa']),
              grid: grids.current(),
            });
            grids.reset(true);
            canvas.dataset['playback'] = 'true';
            delete canvas.dataset['grid'];
          }
          return;
        }
      }
      grids.load(ma);
    },
    reset() {
      atlas.reset();
      preview = undefined;
      delete canvas.dataset['playback'];
      detail.reset();
      grids.reset();
    },
    active: () => preview !== undefined,
    draw(context, ma, size, width, height) {
      const image = grids.current();
      if (preview) preview(context, ma, size, width, height);
      else terrain(context, image, camera, width, height, detail.read(camera));
      if (image || preview) blend.composite(context, size);
    },
  };
}
