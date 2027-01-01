/**
 * How wide the view of Sagittarius A* is, for its story to keep up with the camera: the stretch of
 * the way in is the container's `data-centre` as well, which the styles and the tests read.
 */

import { Vector3, type Group } from 'three';

import type { LayerHost } from '../../globe/layerHost';
import { centreStretchAt } from './centreWayIn';
import { WIDTH_PER_DISTANCE } from './cluster/clusterWayIn';

/** Told how wide the view is, AU, and what holds it; null once the black hole is left. */
export type Seen = (au: number | null, container: HTMLElement) => void;

/** Tells `seen` how wide the view is whenever that changes. */
export function widthTeller(
  host: Pick<LayerHost, 'camera' | 'container' | 'afterRender'>,
  group: Group,
  seen: Seen,
): () => void {
  const centre = new Vector3();
  const axis = new Vector3();
  let told: number | null = null;
  const { dataset } = host.container;
  function tell(): void {
    if (!group.visible) {
      if (told === null) return;
      told = null;
      delete dataset['centre'];
      seen(null, host.container);
      return;
    }
    const off = host.camera.position.distanceTo(centre.setFromMatrixPosition(group.matrix));
    const wide = (off / axis.setFromMatrixColumn(group.matrix, 0).length()) * WIDTH_PER_DISTANCE;
    if (told !== null && Math.abs(wide / told - 1) < 1e-3) return;
    told = wide;
    dataset['centre'] = centreStretchAt(wide)?.id ?? '';
    seen(wide, host.container);
  }
  host.afterRender(tell);
  return tell;
}
