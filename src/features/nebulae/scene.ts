import type { Animation, animation } from './evolution';
import { frames } from './fieldStars';
import { distance, travel, timeView } from './focus';
import { particles } from './projection';
import type { Approach } from './journey';
import { offscreen } from './offscreen';
import { FARTHEST, NEAREST, nebulaRuler } from './ruler';
import { PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { element } from '../../ui/dom';
import type { Nebula } from './catalogue';
import type { Cloud } from './cloud';
export { volume } from './cloud';

export interface Model extends Approach {
  animate(build: typeof animation): { seek: Animation['seek']; end: () => void };
  refresh(): void;
  reset(): void;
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
    // A label over the gas still zooms it: the orbit listens on the canvas beneath.
    label.addEventListener(
      'wheel',
      (event) => {
        const canvas = field.querySelector('canvas');
        if (!canvas) return;
        event.preventDefault();
        canvas.dispatchEvent(new WheelEvent('wheel', event));
      },
      { passive: false },
    );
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
        const across = 50 + pos.x * 50;
        label.style.left = String(across) + '%';
        // For the styles, which keep it clear of the ruler's column.
        label.style.setProperty('--across', String(across));
        label.style.top = String(50 - pos.y * 50) + '%';
      }
    },
    dispose() {
      for (const { label } of tags) label.remove();
    },
  };
}

/**
 * Fit the canvas to its field. `sharpen` draws it coarser while the GPU is slow: its pixels per
 * CSS pixel fall with the volume's scale, to one at the least (as sharp as a plain screen), and
 * the share it returns keeps the volume's own size in CSS pixels as the offscreen worked it out.
 */
function resize(
  field: HTMLElement,
  renderer: WebGLRenderer,
  camera: PerspectiveCamera,
  pixels: { value: number },
  draw: () => void,
) {
  let width = 0,
    height = 0,
    // Pixels per CSS pixel on a quick GPU, and the lens's half-height slope.
    sharpest = 1,
    slope = 1;
  const apply = (ratio: number) => {
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    pixels.value = renderer.domElement.height / (2 * slope);
  };
  const fit = () => {
    const w = field.clientWidth,
      h = field.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    width = w;
    height = h;
    sharpest = Math.min(3, window.devicePixelRatio, Math.sqrt(5000000 / (w * h)));
    camera.aspect = w / h;
    // Widen the lens on tall screens without shifting the photo registration.
    slope = Math.tan(Math.PI / 9) / Math.min(1, camera.aspect);
    camera.fov = (360 * Math.atan(slope)) / Math.PI;
    camera.updateProjectionMatrix();
    apply(sharpest);
    draw();
  };
  const observer = new ResizeObserver(fit);
  observer.observe(field);
  return {
    fit,
    sharpen(scale: number) {
      const ratio = Math.max(Math.min(1, sharpest), sharpest * scale);
      if (Math.abs(ratio - renderer.getPixelRatio()) > 0.01) apply(ratio);
      return sharpest / ratio;
    },
    disconnect: () => {
      observer.disconnect();
    },
  };
}
function stage(field: HTMLElement, id: Nebula['id']) {
  const renderer = new WebGLRenderer({ alpha: true });
  const camera = new PerspectiveCamera(40, 1, 0.01, 30);
  const canvas = renderer.domElement;
  canvas.setAttribute(
    'aria-label',
    '3D model. Drag to orbit, pinch or scroll to zoom. Zoom out past the nebula to return.',
  );
  field.dataset['field'] = id;
  field.append(canvas);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = NEAREST;
  controls.maxDistance = FARTHEST;
  return { renderer, camera, canvas, controls, scene: new Scene() };
}

/** How much farther than its orbit the camera is at the start of the way in (t = 0). */
const PULL_BACK = 1.6;

/** Turning, zooming, and the camera's part of the way to and from the map. */
function orbits(
  camera: PerspectiveCamera,
  controls: OrbitControls,
  flight: ReturnType<typeof travel>,
  leave: () => void,
  draw: () => void,
) {
  // The orbit's radius when the way out began; null while inside.
  let base: number | null = null;
  const farthest = () => controls.getDistance() >= controls.maxDistance * 0.995;
  return {
    angle(yaw: number, pitch: number) {
      flight.stop();
      controls.target.set(0, 0, 0);
      camera.position.set(Math.sin(yaw), pitch, Math.cos(yaw)).setLength(distance);
      controls.update();
    },
    /** Where the ruler says: its slider at once, a stop or a press of + or − in a glide. */
    go: (to: number, transition: 'glide' | 'instant') => {
      // On the way in or out, the journey moves the camera, not the ruler.
      if (base !== null) return;
      if (transition === 'instant') {
        flight.stop();
        camera.position.sub(controls.target).setLength(to).add(controls.target);
        controls.update();
      } else if (to >= controls.maxDistance * 0.995 && farthest()) {
        // A press of − at the farthest orbit is the way back to the map. The slider only
        // reaches that orbit, so nobody is dragged out.
        leave();
      } else flight.zoom(to);
    },
    at: (t: number) => {
      if (t >= 1) {
        controls.enabled = true;
        if (base !== null)
          camera.position.sub(controls.target).setLength(base).add(controls.target);
        base = null;
        draw();
        return;
      }
      flight.stop();
      controls.enabled = false;
      base ??= controls.getDistance();
      // Not controls.update(): that would hold the camera inside the farthest orbit.
      const r = base * (1 + PULL_BACK * (1 - t) ** 1.5);
      camera.position.sub(controls.target).setLength(r).add(controls.target);
      camera.updateMatrixWorld();
      draw();
    },
    farthest,
  };
}

function placeRuler(
  item: Nebula,
  field: HTMLElement,
  photo: HTMLImageElement,
  { canvas, controls }: ReturnType<typeof stage>,
  orbit: ReturnType<typeof orbits>,
  draw: () => void,
  active: () => Scene | undefined,
) {
  const ruler = nebulaRuler(item, canvas, orbit.go);
  ruler.say(controls.getDistance());
  controls.addEventListener('change', () => {
    draw();
    if (!active()) ruler.say(controls.getDistance());
  });
  // Beside the picture, not in it: the way in and out scales what is in it.
  field.after(ruler.node);
  const refresh = () => {
    ruler.node.hidden = photo.hidden !== true;
    draw();
  };
  refresh();
  return { ruler, refresh };
}

export function createModel(
  field: HTMLElement,
  item: Nebula,
  cloud: Cloud,
  photo: HTMLImageElement,
  select: Select,
  leave: () => void,
): Model {
  const { id } = item;
  const stageView = stage(field, id);
  const { renderer, camera, canvas, controls, scene } = stageView;
  const model = particles(cloud, id, photo);
  const volume = offscreen(renderer, model.volume);
  volume.quad.renderOrder = -0.5;
  scene.add(model.atmosphere, model.dust, volume.quad, model.gas);
  const flight = travel(camera, controls);
  const tags = markers(field, cloud, camera, select, photo, id, (point) => {
    flight.focus(point);
  });
  const motion = timeView(id, model, cloud.light, stageView, flight, () => {
    draw();
  });
  const draw = () => {
    const active = motion.scene();
    if (active) {
      renderer.render(active, camera);
      return;
    }
    if (photo.hidden === true && canvas.isConnected) {
      volume.render(camera, 0.5 * canvasFit.sharpen(volume.scale));
      renderer.render(scene, camera);
    }
    tags.place(model.cut.value);
  };
  const orbit = orbits(camera, controls, flight, leave, draw);
  const canvasFit = resize(field, renderer, camera, model.pixels, draw);
  canvasFit.fit();
  model.listen(draw);
  orbit.angle(0, 0);
  const rail = placeRuler(item, field, photo, stageView, orbit, draw, motion.scene);
  return {
    at: orbit.at,
    farthest: () => !motion.scene() && orbit.farthest(),
    animate: motion.start,
    refresh: rail.refresh,
    reset() {
      tags.clear();
      orbit.angle(0, 0);
    },
    side() {
      tags.clear();
      orbit.angle(Math.PI / 2, 0);
    },
    slice() {
      if (controls.target.z > 0 && !model.cut.value) {
        tags.clear();
        flight.focus();
      }
      model.cut.value = !model.cut.value;
      draw();
    },
    dispose() {
      flight.stop();
      canvasFit.disconnect();
      controls.dispose();
      model.dispose();
      volume.dispose();
      tags.dispose();
      rail.ruler.node.remove();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
