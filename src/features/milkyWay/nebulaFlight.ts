import { Group, Vector3 } from 'three';
import type { LayerHost } from '../../globe/layerHost';
import type { Passage, Way } from '../nebulae';

function ease(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

// Move the galactic layers relative to the observer. Their local matrices can
// still update with the clock, and the globe's camera and URL never change.
export function travel(
  host: LayerHost,
  galaxy: Group,
  target: Vector3,
): { step(t: number, screen?: Vector3): Vector3; restore(): void } {
  const moving = new Group();
  const others = ['nearby-stars', 'black-holes'].flatMap(
    (name) => host.scene.getObjectByName(name) ?? [],
  );
  host.scene.add(moving);
  moving.add(galaxy, ...others);
  const eye = host.camera.position.clone();
  const ray = target.clone().sub(eye);
  const forward = host.camera.getWorldDirection(new Vector3()).multiplyScalar(ray.length());
  return {
    step(t: number, screen?: Vector3) {
      const aim = screen
        ? screen
            .applyMatrix4(host.camera.projectionMatrixInverse)
            .applyQuaternion(host.camera.quaternion)
            .setLength(ray.length())
        : forward;
      const remaining = ray
        .clone()
        .lerp(aim, ease(t / 0.72))
        .multiplyScalar(1 - 0.9999 * ease(t));
      moving.position.copy(remaining).sub(ray);
      host.requestRender();
      return remaining.add(eye).project(host.camera);
    },
    restore() {
      host.scene.add(...moving.children.slice());
      moving.removeFromParent();
      host.requestRender();
    },
  };
}

/**
 * The way between the Milky Way and a nebula, at any point along it: 0 is the map with the
 * nebula's marker, 1 is inside the nebula. The Galaxy slides past towards the marker while the
 * nebula's stage grows out of it, so zooming can run the way in either direction and stop
 * anywhere. The globe's camera and URL never change; at either end the Galaxy is put back.
 */
export function nebulaFlight(host: LayerHost, galaxy: Group, target: Vector3): Passage {
  return (dialog, field): Way => {
    let path: ReturnType<typeof travel> | null = null;
    let centre = { x: 0, y: 0 };
    function settle() {
      path?.restore();
      path = null;
      host.container.classList.remove('neb-travelling');
      field.style.removeProperty('transform');
    }
    return {
      at(t) {
        if (t >= 1) {
          settle();
          return;
        }
        if (!path) {
          host.container.classList.add('neb-travelling');
          path = travel(host, galaxy, target);
          // Where the stage sits untransformed; the way moves it from the marker to there.
          field.style.removeProperty('transform');
          const box = field.getBoundingClientRect();
          centre = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
        }
        const point = path.step(t);
        const map = host.container.getBoundingClientRect();
        const near = ease((t - 0.42) / 0.58);
        const x = (map.left + ((1 + point.x) * map.width) / 2 - centre.x) * (1 - near);
        const y = (map.top + ((1 - point.y) * map.height) / 2 - centre.y) * (1 - near);
        const scale = 0.03 + 0.97 * ease(t * t * (2 - t));
        field.style.transform =
          'translate(' + String(x) + 'px,' + String(y) + 'px) scale(' + String(scale) + ')';
        dialog.style.setProperty('--neb-sky', String(ease((t - 0.35) / 0.57)));
        dialog.style.setProperty('--neb-ui', String(ease((t - 0.7) / 0.3)));
      },
      end: settle,
    };
  };
}
