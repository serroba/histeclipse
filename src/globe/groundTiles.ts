/** A close-up needs either imagery or relief. Keep their caches and budgets independent. */
import type { PerspectiveCamera, WebGLRenderer } from 'three';
import type { Globe } from './globe';
import type { TileLimits } from './tileLimits';
import type { EarthSurfaces } from './earthSurfaces';
import type { ReliefPainter } from './reliefPaint';
import { createEarthTileLayer } from './earthTiles';
import { groundDetail } from './groundDetail';
import { createReliefTileLayer } from './reliefTileLayer';

export function groundTiles(
  earth: Parameters<typeof createEarthTileLayer>[0],
  renderer: WebGLRenderer,
  container: HTMLElement,
  invalidate: () => void,
  limits: TileLimits | null,
): Pick<Globe, 'setEarthTiles'> & {
  update(
    camera: PerspectiveCamera,
    now: number,
    surfaces: Pick<EarthSurfaces, 'deepTime' | 'todaysGround'>,
    relief?: ReliefPainter,
  ): boolean;
} {
  const tileOptions = (name: string) => ({
    limits,
    pixels: () => renderer.domElement.height,
    requestRender: invalidate,
    reportLevel: (z: number) => {
      if (z > 0) container.dataset[`${name}Level`] = String(z);
      else Reflect.deleteProperty(container.dataset, `${name}Level`);
    },
    report: (...counts: number[]) => (container.dataset[name] = counts.join('/')),
  });
  const earthTiles = createEarthTileLayer(earth, {
    ...tileOptions('earthTiles'),
    detail: groundDetail,
    anisotropy: renderer.capabilities.getMaxAnisotropy(),
  });
  const reliefTiles = createReliefTileLayer(earth, tileOptions('reliefTiles'));

  return {
    setEarthTiles: (tiles, folder) => {
      if ('offset' in tiles) reliefTiles.enable(tiles, folder);
      else earthTiles.enable(tiles, folder);
    },
    update(camera, now, surfaces, painter) {
      const detail = surfaces.deepTime ? undefined : painter;
      const relief = reliefTiles.update(
        camera,
        (surfaces.todaysGround || !!detail) && earth.visible,
        now,
        detail,
      );
      return (
        earthTiles.update(camera, !detail && !surfaces.deepTime && earth.visible, now) || relief
      );
    },
  };
}
