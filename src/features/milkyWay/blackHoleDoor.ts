/**
 * The way in to a black hole's close-up (`blackHole/stage.ts`), which loads on the first visit.
 * From the Galaxy it is flown into from the black hole's own ring; on a link, before the Galaxy
 * is drawn, it opens out of the middle of the screen.
 */

import { Group, Vector3 } from 'three';

import { valueOf, type BlackHole } from '../../data/blackHoles';
import type { GlobeLayer, LayerFactory, LayerHost } from '../../globe/layerHost';
import { centred, type Passage } from '../nebulae';
import { blackHoleAt } from './galaxyBlackHoles';
import { sunInModel } from './galaxyPlacement';
import { nebulaFlight } from './nebulaFlight';

export interface DoorInput {
  readonly hole: BlackHole;
  readonly jd: number;
}

function wayTo(host: LayerHost, { ra, dec, kpc }: BlackHole): Passage {
  const galaxy = host.scene.getObjectByName('galaxy');
  if (!(galaxy instanceof Group) || !galaxy.visible) return centred;
  const at = blackHoleAt({ ra, dec, kpc: valueOf(kpc) }, sunInModel(0));
  const target = new Vector3(...at).applyMatrix4(galaxy.matrix);
  // Behind the camera there is no ring to fly to.
  if (target.clone().applyMatrix4(host.camera.matrixWorldInverse).z >= 0) return centred;
  return nebulaFlight(host, galaxy as Group, target);
}

/** Opens for the black hole it is given, closes for null; `left` when the reader closes it. */
export function blackHoleDoor(
  left: () => void,
  failed: () => void,
): LayerFactory<DoorInput | null> {
  return (host): GlobeLayer<DoorInput | null> => {
    let open: { key: string; close: () => void } | null = null;
    function shut(): void {
      const was = open;
      open = null;
      was?.close();
    }
    return {
      update(input) {
        if (input === null) {
          shut();
          return;
        }
        if (open?.key === input.hole.key) return;
        shut();
        const visit: { key: string; close: () => void } = {
          key: input.hole.key,
          close: () => undefined,
        };
        open = visit;
        import('./blackHole/stage').then(
          ({ openHole }) => {
            if (open !== visit) return;
            visit.close = openHole({
              ...input,
              passage: wayTo(host, input.hole),
              closed: () => {
                if (open !== visit) return;
                open = null;
                left();
              },
            });
          },
          () => {
            if (open !== visit) return;
            open = null;
            failed();
          },
        );
      },
      dispose: shut,
    };
  };
}
