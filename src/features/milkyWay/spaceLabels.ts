/**
 * Names for things far out in space, the Galaxy's parts or a figure's: far out they project to a
 * depth of 1 (the scene's near plane is a ten-thousandth of an Earth radius, the Galaxy 10¹⁴
 * away), where the label layout drops them, so each is named at a stand-in on the same line of
 * sight a million radii from the camera, the same place on screen, moved there before every
 * layout (made before the labels, so its hook runs first).
 */

import { Vector3, type Matrix4 } from 'three';
import { createNameLabels, type LayerHost } from '../../globe/layerHost';

/** How far from the camera, Earth radii, a name's stand-in lies: near enough to project. */
const NAMED_AT = 1e6;

/** A thing to name: its key, its words, and where it is, before the matrix. */
interface SpaceName {
  readonly key: string;
  readonly name: string;
  readonly at: readonly [number, number, number];
}

/** Names laid out in space. */
export interface SpaceLabels {
  /** Name these points, through `matrix`; null names none. */
  show(found: readonly SpaceName[] | null, matrix: Matrix4): void;
}

export function spaceLabels(
  host: LayerHost,
  options: {
    readonly className: string;
    readonly labelClass: string;
    readonly testId: string;
    /** A tap on a name picks `${pickPrefix}:${key}`. */
    readonly pickPrefix: string;
  },
): SpaceLabels {
  let named: { readonly at: Vector3; readonly stand: Vector3 }[] = [];
  host.afterRender(() => {
    const eye = host.camera.position;
    for (const { at, stand } of named) stand.copy(at).sub(eye).setLength(NAMED_AT).add(eye);
  });
  const names = createNameLabels(host, options);
  return {
    show(found, matrix) {
      if (found === null) {
        named = [];
        names.show(null);
        return;
      }
      const eye = host.camera.position;
      const placed = found.map(({ key, name, at }) => {
        const point = new Vector3(...at).applyMatrix4(matrix);
        const stand = point.clone().sub(eye).setLength(NAMED_AT).add(eye);
        return { at: point, stand, key, name };
      });
      named = placed;
      names.show(
        placed.map(({ key, name, stand }) => ({
          key,
          name,
          pick: `${options.pickPrefix}:${key}`,
          scene: stand,
        })),
      );
    },
  };
}
