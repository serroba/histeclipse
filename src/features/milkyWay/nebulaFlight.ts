import { Group, Vector3 } from 'three';
import type { LayerHost } from '../../globe/layerHost';

function ease(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

// Move the galactic layers relative to the observer. Their local matrices can
// still update with the clock, and the globe's camera and URL never change.
function travel(host: LayerHost, galaxy: Group, target: Vector3) {
  const moving = new Group();
  const stars = host.scene.getObjectByName('nearby-stars');
  host.scene.add(moving);
  moving.add(galaxy);
  if (stars) moving.add(stars);
  const eye = host.camera.position.clone();
  const ray = target.clone().sub(eye);
  const forward = host.camera.getWorldDirection(new Vector3()).multiplyScalar(ray.length());
  return {
    step(t: number) {
      const remaining = ray
        .clone()
        .lerp(forward, ease(t / 0.72))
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

export function nebulaFlight(
  host: LayerHost,
  galaxy: Group,
  target: Vector3,
): (dialog: HTMLDialogElement, field: HTMLElement, ready: Promise<void>) => void {
  return (dialog, field, ready) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    dialog.classList.add('neb-arriving');
    host.container.classList.add('neb-travelling');
    const path = travel(host, galaxy, target);
    let frame = 0,
      finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(frame);
      path.restore();
      host.container.classList.remove('neb-travelling');
      dialog.classList.remove('neb-arriving');
      field.style.removeProperty('transform');
      dialog.removeEventListener('close', finish);
    }
    dialog.addEventListener('close', finish);
    void ready.then(() => {
      if (finished) return;
      const box = field.getBoundingClientRect();
      const map = host.container.getBoundingClientRect();
      let start: number | undefined;
      function step(now: number) {
        if (!dialog.open) {
          finish();
          return;
        }
        start ??= now;
        const t = Math.min(1, (now - start) / 1650);
        const point = path.step(t);
        const settle = ease((t - 0.42) / 0.58);
        const x =
          (map.left + ((1 + point.x) * map.width) / 2 - box.left - box.width / 2) * (1 - settle);
        const y =
          (map.top + ((1 - point.y) * map.height) / 2 - box.top - box.height / 2) * (1 - settle);
        const scale = 0.03 + 0.97 * ease(t * t * (2 - t));
        field.style.transform =
          'translate(' + String(x) + 'px,' + String(y) + 'px) scale(' + String(scale) + ')';
        dialog.style.setProperty('--neb-sky', String(ease((t - 0.35) / 0.57)));
        dialog.style.setProperty('--neb-ui', String(ease((t - 0.7) / 0.3)));
        if (t < 1) frame = requestAnimationFrame(step);
        else finish();
      }
      frame = requestAnimationFrame(step);
    }, finish);
  };
}
