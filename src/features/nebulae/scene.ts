import { particles } from './projection';
import { PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { element } from '../../ui/dom';
import type { Nebula } from './catalogue';
import type { Cloud } from './cloud';
export { volume } from './cloud';

export interface Model {
  reset(): void;
  zoom(factor: number): void;
  side(): void;
  slice(): void;
  dispose(): void;
}

type Select = (name?: string, detail?: string) => void;

function markers(field: HTMLElement, cloud: Cloud, camera: PerspectiveCamera, select: Select) {
  const tags = cloud.landmarks.map(({ name, detail, at }) => {
    const label = element(
      'button',
      { type: 'button', class: 'neb-tag', 'aria-pressed': 'false' },
      name,
    );
    label.addEventListener('click', () => {
      const active = label.getAttribute('aria-pressed') !== 'true';
      for (const tag of tags)
        tag.label.setAttribute('aria-pressed', String(active && tag.label === label));
      if (active) select(name, detail);
      else select();
    });
    field.append(label);
    return { label, at: new Vector3(...at) };
  });
  return {
    place(cut: boolean) {
      for (const { label, at } of tags) {
        const pos = at.clone().project(camera);
        label.hidden =
          (cut && at.z > 0) ||
          Math.abs(pos.z) > 1 ||
          Math.abs(pos.x) > 0.96 ||
          Math.abs(pos.y) > 0.96;
        label.style.left = String(50 + pos.x * 50) + '%';
        label.style.top = String(50 - pos.y * 50) + '%';
      }
    },
    dispose() {
      for (const { label } of tags) label.remove();
    },
  };
}

export function createModel(
  field: HTMLElement,
  id: Nebula['id'],
  cloud: Cloud,
  photo: HTMLImageElement,
  select: Select,
  leave?: () => void,
): Model {
  const renderer = new WebGLRenderer({ alpha: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.01, 30);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label', '3D model. Drag to orbit, pinch or scroll to zoom.');
  field.append(canvas);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = 0.09;
  const model = particles(cloud, id, photo);
  scene.add(model.atmosphere, model.dust, model.gas);
  const tags = markers(field, cloud, camera, select);
  const distance = 3.12;
  const draw = () => {
    renderer.render(scene, camera);
    tags.place(model.cut.value);
  };
  function angle(yaw: number, pitch: number) {
    camera.position.set(Math.sin(yaw), pitch, Math.cos(yaw)).setLength(distance);
    controls.update();
    draw();
  }
  const fit = () => {
    const w = field.clientWidth,
      h = field.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(3, window.devicePixelRatio, Math.sqrt(5000000 / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Widen the lens on tall screens without shifting the photo registration.
    const slope = Math.tan(Math.PI / 9) / Math.min(1, camera.aspect);
    camera.fov = (360 * Math.atan(slope)) / Math.PI;
    camera.updateProjectionMatrix();
    controls.maxDistance = distance * 1.8;
    model.pixels.value = canvas.height / (2 * slope);
    draw();
  };
  const observer = new ResizeObserver(fit);
  observer.observe(field);
  fit();
  model.listen(draw);
  angle(0, 0);
  controls.addEventListener('change', () => {
    draw();
    if (camera.position.length() >= controls.maxDistance * 0.9999) leave?.();
  });
  return {
    reset() {
      angle(0, 0);
    },
    side() {
      angle(Math.PI / 2, 0);
    },
    slice() {
      model.cut.value = !model.cut.value;
      draw();
    },
    zoom(factor) {
      camera.position.multiplyScalar(1 / factor);
      controls.update();
    },
    dispose() {
      observer.disconnect();
      controls.dispose();
      model.dispose();
      tags.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
