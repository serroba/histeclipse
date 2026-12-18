import { element } from '../../ui/dom';
import { gestures } from '../../ui/orbitGestures';
import type { Place } from '../../data/lineages';
import type { Camera } from './lineageWorld';

export interface Crop {
  zoom: number;
  x: number;
  y: number;
}
export const overview: Crop = { zoom: 1, x: 0.5, y: 0.5 };
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** The normalized part of the grid visible in the canvas. */
export function windowOf(
  width: number,
  height: number,
  crop: Crop = overview,
): { left: number; top: number; w: number; h: number } {
  const w = (width >= 2 * height - 1 ? 1 : width / (2 * height)) / crop.zoom;
  const h = 1 / crop.zoom;
  return { w, h, left: clamp(crop.x - w / 2, 0, 1 - w), top: clamp(crop.y - h / 2, 0, 1 - h) };
}

export function moveCrop(
  crop: Crop,
  width: number,
  height: number,
  dx: number,
  dy: number,
  factor: number,
  x = width / 2,
  y = height / 2,
): Crop {
  const old = windowOf(width, height, crop);
  const zoom = clamp(crop.zoom * factor, 1, 8);
  const next = windowOf(width, height, { ...crop, zoom });
  const left = old.left + ((old.w - next.w) * x) / width - (dx * next.w) / width;
  const top = old.top + ((old.h - next.h) * y) / height - (dy * next.h) / height;
  return {
    zoom,
    x: clamp(left, 0, 1 - next.w) + next.w / 2,
    y: clamp(top, 0, 1 - next.h) + next.h / 2,
  };
}

export function mapTools(
  canvas: HTMLCanvasElement,
  camera: Camera,
  redraw: () => void,
  focus: () => Place | undefined,
): { root: HTMLElement; sync: () => void } {
  const less = element('button', { type: 'button', 'aria-label': 'Zoom map out' }, '−');
  const more = element('button', { type: 'button', 'aria-label': 'Zoom map in' }, '+');
  const fit = element('button', { type: 'button' }, 'Fit');
  const expand = element('button', { type: 'button', 'aria-pressed': 'false' }, 'Expand');
  const level = element('span', {}, '1×');
  const root = element('div', { class: 'map-tools' }, less, level, more, fit, expand);
  canvas.after(root);
  const update = (crop: Crop) => {
    camera.crop = crop;
    level.textContent = String(Math.round(crop.zoom * 10) / 10) + '×';
    less.disabled = crop.zoom <= 1;
    more.disabled = crop.zoom >= 8;
    redraw();
  };
  const move = (dx: number, dy: number, factor: number, x?: number, y?: number) => {
    if (camera.flat !== 1) return;
    update(
      moveCrop(
        camera.crop ?? overview,
        canvas.clientWidth,
        canvas.clientHeight,
        dx,
        dy,
        factor,
        x,
        y,
      ),
    );
  };
  function centred(zoom: number) {
    const point = focus();
    const from = point
      ? { x: (point.longitude + 180) / 360, y: (90 - point.latitude) / 180 }
      : overview;
    update({ ...from, zoom });
  }
  less.disabled = true;
  less.onclick = () => {
    move(0, 0, 1 / 1.5);
  };
  more.onclick = () => {
    if ((camera.crop?.zoom ?? 1) === 1) centred(1.5);
    else move(0, 0, 1.5);
  };
  const reset = () => {
    if (expand.getAttribute('aria-pressed') === 'true') expand.click();
    update(overview);
  };
  fit.onclick = reset;
  expand.onclick = () => {
    const big = canvas.closest('.lineages-stage')?.classList.toggle('map-large') === true;
    camera.expanded = big;
    expand.textContent = big ? 'Compact' : 'Expand';
    expand.setAttribute('aria-pressed', String(big));
    if (big && (camera.crop?.zoom ?? 1) === 1) centred(1);
    root.parentElement?.scrollIntoView({ block: 'start' });
    redraw();
  };
  bindNavigation(canvas, move, reset);
  return {
    root,
    sync() {
      if (camera.orbited !== true) return;
      camera.orbited = false;
      // Match the scale at the centre of the orthographic disc, subject to the map limits.
      update({
        x: (camera.longitude + 180) / 360,
        y: (90 - (camera.latitude ?? 0)) / 180,
        zoom: Math.min(8, Math.PI * 0.92 * (camera.zoom ?? 1)),
      });
    },
  };
}
type Move = (dx: number, dy: number, factor: number, x?: number, y?: number) => void;
function bindNavigation(canvas: HTMLCanvasElement, move: Move, fit: () => void) {
  const active = () => !canvas.classList.contains('is-globe');
  let moved = false,
    distance = 0;
  canvas.addEventListener('pointerdown', () => {
    moved = false;
    distance = 0;
  });
  canvas.addEventListener(
    'click',
    (e) => {
      if (active() && moved) e.stopImmediatePropagation();
    },
    true,
  );
  gestures(
    canvas,
    {
      pageScroll: true,
      drag(dx, dy) {
        distance += Math.hypot(dx, dy);
        if (distance < 4) return;
        moved = true;
        move(dx, dy, 1);
      },
      zoom(point, factor) {
        moved = true;
        move(0, 0, factor, point.x, point.y);
      },
      reset: fit,
    },
    active,
  );
  canvas.addEventListener('keydown', (e) => {
    if (!active()) return;
    const actions: Record<string, () => void> = {
      ArrowLeft: move.bind(null, 50, 0, 1),
      ArrowRight: move.bind(null, -50, 0, 1),
      ArrowUp: move.bind(null, 0, 50, 1),
      ArrowDown: move.bind(null, 0, -50, 1),
      '+': move.bind(null, 0, 0, 1.5),
      '=': move.bind(null, 0, 0, 1.5),
      '-': move.bind(null, 0, 0, 1 / 1.5),
      Home: fit,
    };
    const fn = actions[e.key];
    if (fn) {
      e.preventDefault();
      e.stopPropagation();
      fn();
    }
  });
}
