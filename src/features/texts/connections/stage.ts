import { element } from '../../../ui/dom';
import { gestures } from '../../../ui/orbitGestures';
import { draw } from './draw';
import type { Vertex } from './graph';
import type { Camera, Pixel, Scene } from './layout';

export function button(title: string, action: () => void, short = title): HTMLButtonElement {
  const control = element('button', { type: 'button', title, 'aria-label': title }, short);
  control.addEventListener('click', action);
  return control;
}

function closest(pixels: Pixel[], x: number, y: number) {
  let nearest: Vertex | undefined;
  let distance = 23;
  for (const p of pixels) {
    const label = p.label;
    if (label && Math.abs(x - label.x) <= label.w / 2 && Math.abs(y - label.y) <= label.h / 2)
      return p.site.node;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < distance) {
      nearest = p.site.node;
      distance = d;
    }
  }
  return nearest;
}

function describe(scene: Scene, node: Vertex) {
  const incoming = scene.lines.find((l) => l.to === node);
  if (!incoming) return node.title;
  return incoming.from.title + ' · ' + incoming.reason.toLowerCase() + ' · ' + node.title;
}

function controls(canvas: HTMLCanvasElement, redraw: () => void) {
  const camera = { yaw: 0, tilt: 0, zoom: 1 };
  function reset() {
    Object.assign(camera, { yaw: 0, tilt: 0, zoom: 1 });
    redraw();
  }
  function rotate(dx: number, dy: number) {
    camera.yaw += dx * 0.006;
    camera.tilt = Math.min(1.4, Math.max(-1.4, camera.tilt + dy * 0.006));
    redraw();
  }
  function zoom(factor: number) {
    camera.zoom = Math.max(0.6, Math.min(3, camera.zoom * factor));
    redraw();
  }
  const keys: Record<string, () => void> = {
    ArrowLeft: () => {
      rotate(-32, 0);
    },
    ArrowRight: () => {
      rotate(32, 0);
    },
    ArrowUp: () => {
      rotate(0, -32);
    },
    ArrowDown: () => {
      rotate(0, 32);
    },
    '+': () => {
      zoom(1.2);
    },
    '-': () => {
      zoom(1 / 1.2);
    },
    Home: reset,
  };
  canvas.addEventListener('keydown', (e) => {
    const run = keys[e.key];
    if (run) {
      e.preventDefault();
      run();
    }
  });
  const tools = element(
    'div',
    { class: 'cx-tools' },
    button(
      'Zoom out',
      () => {
        zoom(1 / 1.2);
      },
      '−',
    ),
    button('Reset camera', reset, 'Reset'),
    button(
      'Zoom in',
      () => {
        zoom(1.2);
      },
      '+',
    ),
  );
  return { camera, tools, rotate, reset, zoom };
}

interface Stage {
  readonly camera: Camera;
  root: HTMLElement;
  show(next: Scene, animate?: boolean): void;
  highlight: (node?: Vertex) => void;
  reset(): void;
  suspend(): void;
  resume(): void;
}
export function stage(choose: (node: Vertex) => void): Stage {
  const canvas = surface();
  const hint = element('span', { class: 'cx-hint' });
  let scene: Scene | undefined;
  let pixels: Pixel[] = [];
  let hover: Vertex | undefined;
  let frame = 0;
  const { camera, tools, rotate, reset, zoom } = controls(canvas, redraw);
  const root = element('div', { class: 'cx-stage' }, canvas, hint, tools);
  function redraw() {
    if (scene) pixels = draw(canvas, scene, camera, hover, { x: 0, y: 0 });
  }
  function stop() {
    cancelAnimationFrame(frame);
  }
  function highlight(node?: Vertex) {
    if (node === hover) return;
    hover = node;
    hint.textContent = node && scene ? describe(scene, node) : '';
    canvas.style.cursor = node ? 'pointer' : 'grab';
    redraw();
  }
  gestures(canvas, {
    drag(dx, dy) {
      stop();
      highlight();
      rotate(dx, dy);
    },
    zoom(_, factor) {
      stop();
      zoom(factor);
    },
    reset,
    hover(point) {
      highlight(point ? closest(pixels, point.x, point.y) : undefined);
    },
    tap({ x, y }) {
      const hit = closest(pixels, x, y);
      if (hit) choose(hit);
    },
  });
  const observer = new ResizeObserver(redraw);
  function show(next: Scene, animate = true) {
    stop();
    highlight();
    observer.observe(root);
    const previous = pixels.find((p) => p.site.node === next.focus);
    scene = next;
    if (!animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      redraw();
      return;
    }
    const { dx, dy, moving } = offset(canvas, next, previous);
    const start = performance.now();
    const turn = (now: number) => {
      const k = Math.max(0, 1 - (now - start) / 490) ** 3;
      pixels = draw(
        canvas,
        next,
        { ...camera, zoom: camera.zoom * (1 - 0.28 * k), yaw: camera.yaw + 0.16 * k },
        undefined,
        { x: moving ? k * dx : 0, y: moving ? k * dy : 0 },
      );
      if (k > 0) frame = requestAnimationFrame(turn);
    };
    frame = requestAnimationFrame(turn);
  }
  return {
    root,
    camera,
    show,
    highlight,
    reset,
    // Observing again schedules a draw at the restored size without changing the camera.
    resume: observer.observe.bind(observer, root),
    suspend() {
      stop();
      observer.disconnect();
    },
  };
}

function surface() {
  const canvas = element('canvas', {
    tabindex: '0',
    'aria-label':
      'Connections in 3D. Arrow keys rotate, plus and minus zoom, Home resets. Browse the list to select a connection.',
  });
  return canvas;
}

function offset(canvas: HTMLCanvasElement, next: Scene, previous?: Pixel) {
  const moving = next.sites[0]?.node === next.focus && next.sites[0].x === 0;
  const dx = (previous?.x ?? canvas.clientWidth / 2) - canvas.clientWidth / 2;
  const dy = (previous?.y ?? canvas.clientHeight * 0.48) - canvas.clientHeight * 0.48;
  return { dx, dy, moving };
}
