/**
 * The way in to a black hole's close-up (`blackHole/stage.ts`), which loads on the first visit.
 * Fly to the ring in the Galaxy, then in among the stars of the close-up.
 */

import { Group, Vector3 } from 'three';

import { valueOf, type BlackHole } from '../../data/blackHoles';
import { needing } from '../../globe/layerCapabilities';
import type { GlobeLayer, LayerFactory, LayerHost } from '../../globe/layerHost';
import type { HoleVisit, OpenHole } from './blackHole/stage';
import { blackHoleAt } from './galaxyBlackHoles';
import { sunInModel } from './galaxyPlacement';
import { travel } from './nebulaFlight';

export interface DoorInput {
  readonly hole: BlackHole;
  readonly jd: number;
  /** Whether the view is at its ring in the Galaxy, where the way in starts and the way out ends. */
  readonly there: () => boolean;
}

/** The close-up asked for: on its way, open, or flying out. */
interface Visit {
  readonly key: string;
  readonly there: () => boolean;
  /** The view has gone somewhere else, and its own camera flies there. */
  gone: boolean;
  stage: OpenHole | null;
}

/** The same sky fills the screen throughout. The two cameras trade places
 * as we cross from light-years to the scale of a single orbit. */
function wayTo(
  host: LayerHost,
  { ra, dec, kpc }: BlackHole,
  visit: Pick<Visit, 'gone'>,
): HoleVisit['passage'] {
  const at = blackHoleAt({ ra, dec, kpc: valueOf(kpc) }, sunInModel(0));
  return (dialog, field, position) => {
    let path: ReturnType<typeof travel> | null = null;
    function settle() {
      path?.restore();
      path = null;
      host.container.classList.remove('neb-travelling', 'hole-travelling');
    }
    return {
      at(t) {
        if (t >= 1) {
          settle();
          return;
        }
        // Two ways to move the Galaxy would fight: the close-up fades into the camera's own.
        if (visit.gone) settle();
        const galaxy = host.scene.getObjectByName('galaxy');
        if (!path && !visit.gone && galaxy instanceof Group && galaxy.visible) {
          const target = new Vector3(...at).applyMatrix4(galaxy.matrix);
          if (target.clone().applyMatrix4(host.camera.matrixWorldInverse).z < 0) {
            path = travel(host, galaxy as Group, target);
            host.container.classList.add('neb-travelling', 'hole-travelling');
          }
        }
        // On a phone the orbit sits above the text. Aim at the same pixel in
        // both views, including on the way back after rotating the system.
        const hole = position();
        path?.step(
          Math.min(1, t / 0.7),
          hole && field.clientWidth > 0 && field.clientHeight > 0
            ? new Vector3(
                (2 * hole.x) / field.clientWidth - 1,
                1 - (2 * hole.y) / field.clientHeight,
                0,
              )
            : undefined,
        );

        const fade = Math.min(1, Math.max(0, (t - 0.32) / 0.36));
        dialog.style.setProperty('--neb-sky', String(fade * fade * (3 - 2 * fade)));
        dialog.style.setProperty('--neb-ui', String(Math.max(0, (t - 0.82) / 0.18)));
      },
      end: settle,
    };
  };
}

/** Opens for the black hole it is given, flies out for null; `left` when the reader leaves it. */
export function blackHoleDoor(
  left: () => void,
  failed: () => void,
): LayerFactory<DoorInput | null, 'approaching'> {
  return needing(['approaching'], (host): GlobeLayer<DoorInput | null> => {
    // A direct visit (for example, Watch a black hole feed) sets the galaxy
    // destination and close-up together. Let the first camera reach the ring.
    let pending: (() => void) | null = null;
    host.afterRender(() => {
      if (!pending || host.approaching()) return;
      const enter = pending;
      pending = null;
      enter();
    });
    let open: Visit | null = null;
    /** One flying out after the view has left it. */
    let leaving: Visit | null = null;
    function shut(): void {
      pending = null;
      const were = [leaving, open];
      leaving = open = null;
      for (const visit of were) visit?.stage?.close();
    }
    /** The view has left it, by the browser's Back: fly out of it too. */
    function leave(): void {
      if (open === null) return;
      pending = null;
      leaving = open;
      open = null;
      leaving.gone = !leaving.there();
      leaving.stage?.leave();
    }
    return {
      update(input) {
        if (input === null) {
          leave();
          return;
        }
        if (open?.key === input.hole.key) return;
        shut();
        const visit: Visit = {
          key: input.hole.key,
          there: input.there,
          gone: false,
          stage: null,
        };
        open = visit;
        import('./blackHole/stage').then(
          ({ openHole }) => {
            if (open !== visit) return;
            const enter = () => {
              visit.stage = openHole({
                ...input,
                passage: wayTo(host, input.hole, visit),
                closed: () => {
                  if (open !== visit) return;
                  open = null;
                  left();
                },
              });
            };
            if (host.approaching()) pending = enter;
            else enter();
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
  });
}
