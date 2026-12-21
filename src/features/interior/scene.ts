import {
  OrthographicCamera,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  type Texture,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadPicture } from '../../globe/pictureTexture';
import { SHARP_MAPS } from '../../globe/planetLook';
import { setUpRenderer } from '../../globe/rendererSetup';
import { Stage } from '../../stage/stage';
import type { InteriorView } from '../../state/slices/sheets';
import { element } from '../../ui/dom';
import { cutaway, type Sample } from './cutaway';
import { framing } from './framing';
import { km } from './model';

export interface InteriorScene {
  show(view: InteriorView): void;
  readonly closeUp: () => void;
  readonly reset: () => void;
  zoom(factor: number): void;
  heat(enabled: boolean): void;
  expose(enabled: boolean): void;
  dispose(): void;
}

function pointer(canvas: HTMLCanvasElement, e: PointerEvent) {
  const rect = canvas.getBoundingClientRect();
  return new Vector2(
    (2 * (e.clientX - rect.left)) / rect.width - 1,
    1 - (2 * (e.clientY - rect.top)) / rect.height,
  );
}

/** Only cast a ray after the pointer settles. Orbiting and pinching stay free of hit tests. */
function depthLabel(
  host: HTMLElement,
  canvas: HTMLCanvasElement,
  controls: OrbitControls,
  pick: (point: Vector2) => Sample | undefined,
) {
  const label = element('div', { class: 'inside-probe', hidden: '' });
  host.append(label);
  let pending: number | undefined;
  function hide() {
    window.clearTimeout(pending);
    label.hidden = true;
  }
  controls.addEventListener('change', hide);
  // The wheel eases the camera independently of OrbitControls. Drop the old
  // sample before the view moves under a stationary pointer.
  host.addEventListener('wheel', hide, { capture: true });
  canvas.addEventListener('keydown', hide);
  canvas.addEventListener('pointerdown', hide);
  canvas.addEventListener('pointerleave', hide);
  canvas.addEventListener('pointermove', (e) => {
    hide();
    if (e.buttons !== 0 || e.pointerType !== 'mouse') return;
    const { offsetX, offsetY } = e;
    pending = window.setTimeout(() => {
      const sample = pick(pointer(canvas, e));
      if (sample === undefined) return;
      label.textContent = sample.name + ' · ' + km(sample.depth) + ' km deep';
      label.hidden = false;
      const x = Math.min(canvas.clientWidth - label.offsetWidth - 6, offsetX + 12);
      label.style.left = String(Math.max(6, x)) + 'px';
      label.style.top = String(offsetY < 50 ? offsetY + 16 : offsetY - 44) + 'px';
    }, 85);
  });
  return { dispose: hide };
}

function listen(
  canvas: HTMLCanvasElement,
  controls: OrbitControls,
  scene: InteriorScene,
  pick: (point: Vector2) => void,
) {
  canvas.tabIndex = 0;
  canvas.setAttribute(
    'aria-label',
    '3D Earth cutaway. Arrow keys turn, plus and minus zoom, Home resets.',
  );
  const keys: Record<string, () => void> = {
    ArrowLeft: () => {
      controls.rotateLeft(-0.16);
    },
    ArrowRight: () => {
      controls.rotateLeft(0.16);
    },
    ArrowUp: () => {
      controls.rotateUp(-0.16);
    },
    ArrowDown: () => {
      controls.rotateUp(0.16);
    },
    '+': () => {
      scene.zoom(1.25);
    },
    '=': () => {
      scene.zoom(1.25);
    },
    '-': () => {
      scene.zoom(0.8);
    },
    Home: scene.reset,
  };
  canvas.addEventListener('keydown', (event) => {
    if (event.altKey || event.metaKey || event.ctrlKey || !Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    keys[event.key]?.();
  });
  // A drag ending over the core, or the second finger of a pinch, is not a pick.
  let start: Vector2 | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    start = e.isPrimary && e.button === 0 ? new Vector2(e.clientX, e.clientY) : null;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (start !== null && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5) start = null;
  });
  canvas.addEventListener('pointercancel', () => {
    start = null;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (start === null) return;
    start = null;
    pick(pointer(canvas, e));
  });
}

function prepare(map: Texture, renderer: WebGLRenderer) {
  map.wrapS = RepeatWrapping;
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return map;
}

function addEarth(
  stage: Stage<OrthographicCamera>,
  renderer: WebGLRenderer,
  base: string,
  onDetail: (amount: number) => void,
) {
  const map = new TextureLoader().load(base + 'textures/earth-blue-marble-2048.webp', () => {
    stage.invalidate();
  });
  const model = cutaway(prepare(map, renderer));
  let lastDetail = -1;
  stage.scene.add(model.root);
  stage.add(model);
  const { maxTextureSize } = renderer.capabilities;
  const large = maxTextureSize >= 8192 && !matchMedia('(pointer: coarse)').matches;
  let requested = false;
  let closed = false;
  let view: InteriorView = 'whole';
  stage.add({
    beforeRender() {
      const amount = model.zoom(stage.camera.zoom);
      if (amount !== lastDetail) {
        lastDetail = amount;
        onDetail(amount);
      }
      return undefined;
    },
    afterRender() {
      if (requested || maxTextureSize < 4096 || view !== 'whole' || stage.camera.zoom <= 1.1)
        return;
      requested = true;
      void loadPicture(base + (large ? SHARP_MAPS.earth.large : SHARP_MAPS.earth.small)).then(
        (sharp) => {
          if (closed) {
            sharp.dispose();
            return;
          }
          model.sharpen(prepare(sharp, renderer));
          stage.invalidate();
        },
        () => {
          /* Keep the smaller map when offline. */
        },
      );
    },
    dispose() {
      closed = true;
    },
  });
  return {
    heat: model.heat,
    show(next: InteriorView) {
      view = next;
      model.show('whole');
    },
    expose(enabled: boolean) {
      model.show(enabled ? view : 'whole');
      stage.invalidate();
    },
    pick: (point: Vector2) => {
      return model.pick(point, stage.camera);
    },
  };
}

export function createScene(
  host: HTMLElement,
  scale: HTMLElement,
  base: string,
  select: (id: InteriorView | null) => void,
  onDetail: (amount: number) => void,
): InteriorScene {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  setUpRenderer(renderer, window.devicePixelRatio, import.meta.env.DEV || navigator.webdriver);
  const canvas = renderer.domElement;
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 3;
  const stage = new Stage(host, { renderer, camera, styleSize: true });
  const controls = new OrbitControls(camera, canvas);
  const frame = framing(stage, controls, scale, select);
  const model = addEarth(stage, renderer, base, onDetail);
  stage.add(controls);
  stage.add(depthLabel(host, canvas, controls, model.pick));
  stage.resize();
  stage.observeResize();
  stage.start();
  let first = true;
  const scene = {
    heat(enabled: boolean) {
      model.heat(enabled);
      stage.invalidate();
    },
    expose: model.expose.bind(model),
    closeUp: frame.closeUp,
    zoom: frame.zoom,
    reset: frame.reset,
    show(view: InteriorView) {
      model.show(view);
      frame.focus(view, first);
      first = false;
    },
    dispose() {
      stage.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
  listen(canvas, controls, scene, (point) => {
    const hit = model.pick(point);
    if (hit) select(hit.id);
  });
  return scene;
}
