import { frames } from './fieldStars';
import { distance, travel } from './focus';
import { particles } from './projection';
import { PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { element } from '../../ui/dom';
import type { Nebula } from './catalogue';
import type { Cloud } from './cloud';
export { volume } from './cloud';

export interface Model {
  refresh(): void;
  reset(): void;
  zoom(factor: number): void;
  side(): void;
  slice(): void;
  dispose(): void;
}

type Select = (name?: string, detail?: string) => void;

function placePhoto(
  field: HTMLElement,
  photo: HTMLImageElement,
  f: typeof frames.carina,
  tags: { at: Vector3; label: HTMLButtonElement }[],
  chosen?: Vector3,
) {
  function uv(at: Vector3) {
    const k = 1 - at.z / distance;
    return [f.x - 0.5 + (at.x * f.z) / k, 0.5 - f.y - (at.y * f.w) / k] as const;
  }

  const w = field.clientWidth,
    h = field.clientHeight;
  if (photo.naturalWidth === 0 || w === 0 || h === 0) return;
  const fit = Math.min(w / photo.naturalWidth, h / photo.naturalHeight);
  const scale = chosen ? 3 : 1;
  const [cx, cy] = chosen ? uv(chosen) : ([0, 0] as const);
  const width = fit * photo.naturalWidth * scale,
    height = fit * photo.naturalHeight * scale;
  photo.style.transform =
    'translate(' +
    String(-cx * width) +
    'px,' +
    String(-cy * height) +
    'px) scale(' +
    String(scale) +
    ')';
  for (const { at, label } of tags) {
    const [u, v] = uv(at);
    label.hidden = chosen !== undefined && chosen !== at;
    label.style.left = String(w / 2 + (u - cx) * width) + 'px';
    label.style.top = String(h / 2 + (v - cy) * height) + 'px';
  }
}

function markers(
  field: HTMLElement,
  cloud: Cloud,
  camera: PerspectiveCamera,
  select: Select,
  photo: HTMLImageElement,
  id: Nebula['id'],
  focus: (point?: Vector3) => void,
) {
  const f = frames[id];
  let chosen: Vector3 | undefined;
  function clear() {
    chosen = undefined;
    for (const tag of tags) tag.label.setAttribute('aria-pressed', 'false');
    select();
  }
  const image = () => {
    placePhoto(field, photo, f, tags, chosen);
  };
  const tags = cloud.landmarks.map(({ name, detail, at }) => {
    const label = element(
      'button',
      { type: 'button', class: 'neb-tag', 'aria-pressed': 'false' },
      name,
    );
    const point = new Vector3(...at);
    label.addEventListener('click', () => {
      const active = label.getAttribute('aria-pressed') !== 'true';
      for (const tag of tags)
        tag.label.setAttribute('aria-pressed', String(active && tag.label === label));
      chosen = active ? point : undefined;
      if (active) select(name, detail);
      else select();
      if (photo.hidden !== true) image();
      focus(chosen);
    });
    field.append(label);
    return { label, at: point };
  });
  return {
    clear,
    place(cut: boolean) {
      if (photo.hidden !== true) {
        image();
        return;
      }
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

function resize(
  field: HTMLElement,
  renderer: WebGLRenderer,
  camera: PerspectiveCamera,
  pixels: { value: number },
  draw: () => void,
) {
  let width = 0,
    height = 0;
  const fit = () => {
    const w = field.clientWidth,
      h = field.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    width = w;
    height = h;
    renderer.setPixelRatio(Math.min(3, window.devicePixelRatio, Math.sqrt(5000000 / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Widen the lens on tall screens without shifting the photo registration.
    const slope = Math.tan(Math.PI / 9) / Math.min(1, camera.aspect);
    camera.fov = (360 * Math.atan(slope)) / Math.PI;
    camera.updateProjectionMatrix();
    pixels.value = renderer.domElement.height / (2 * slope);
    draw();
  };
  const observer = new ResizeObserver(fit);
  observer.observe(field);
  fit();
  return observer;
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
  field.dataset['field'] = id;
  field.append(canvas);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = 0.09;
  controls.maxDistance = distance * 1.8;
  const model = particles(cloud, id, photo);
  scene.add(model.atmosphere, model.dust, model.gas);
  const flight = travel(camera, controls);
  const tags = markers(field, cloud, camera, select, photo, id, (point) => {
    flight.focus(point);
  });
  const draw = () => {
    if (photo.hidden === true) renderer.render(scene, camera);
    tags.place(model.cut.value);
  };
  function angle(yaw: number, pitch: number) {
    flight.stop();
    controls.target.set(0, 0, 0);
    camera.position.set(Math.sin(yaw), pitch, Math.cos(yaw)).setLength(distance);
    controls.update();
  }
  const observer = resize(field, renderer, camera, model.pixels, draw);
  model.listen(draw);
  angle(0, 0);
  controls.addEventListener('change', () => {
    draw();
    if (controls.getDistance() >= controls.maxDistance * 0.9999) leave?.();
  });
  return {
    refresh: draw,
    reset() {
      tags.clear();
      angle(0, 0);
    },
    side() {
      tags.clear();
      angle(Math.PI / 2, 0);
    },
    slice() {
      if (controls.target.z > 0 && !model.cut.value) {
        tags.clear();
        flight.focus();
      }
      model.cut.value = !model.cut.value;
      draw();
    },
    zoom(factor) {
      flight.stop();
      camera.position
        .sub(controls.target)
        .multiplyScalar(1 / factor)
        .add(controls.target);
      controls.update();
    },
    dispose() {
      flight.stop();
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
