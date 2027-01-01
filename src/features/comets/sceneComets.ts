/**
 * Where each comet is at a moment (#1329), as the layer draws it: the return it is on, its place
 * from Earth, and where its tail ends, pointing away from the Sun.
 */

import { apparitionAt, cometPosition, type Comet } from '../../astro/comets';
import type { SceneComet } from './cometLayer';
import { tailAu } from './look';

const KM_PER_AU = 149_597_870.7;

/**
 * The comets on a return at `jdTT`, placed from Earth, given Earth's place from the Sun (km). The
 * one told of comes first: where names would meet, its is kept.
 */
export function sceneComets(
  comets: readonly Comet[],
  jdTT: number,
  earthKm: readonly [number, number, number],
  told: string | null = null,
): SceneComet[] {
  const [ex, ey, ez] = earthKm;
  const first = (comet: Comet): number => Number(comet.key === told);
  return [...comets]
    .sort((a, b) => first(b) - first(a))
    .flatMap((comet) => {
      const apparition = apparitionAt(comet, jdTT);
      if (apparition === null) return [];
      const [x, y, z] = cometPosition(apparition, jdTT);
      const r = Math.hypot(x, y, z);
      const tail = (tailAu(r / KM_PER_AU) * KM_PER_AU) / r;
      return [
        {
          key: comet.key,
          name: comet.name,
          km: [x - ex, y - ey, z - ez],
          tailKm: [x * (1 + tail) - ex, y * (1 + tail) - ey, z * (1 + tail) - ez],
        },
      ];
    });
}
