/** Navigate the flat Earth using the same geographic target and altitude as the globe. */
import type { GeoPoint, GlobeCamera } from '../state/viewState';

interface View {
  readonly camera: GlobeCamera;
  readonly pixelsPerRadian: number;
  readonly originX: number;
  readonly originY: number;
  readonly minDistance: number;
  readonly maxDistance: number;
}

interface FlatInput {
  view(): View | null;
  move(next: GlobeCamera): void;
  pick(place: GeoPoint | null): void;
}

interface Offset {
  x: number;
  y: number;
}

const centre = { x: 0, y: 0 };
const slop = 6;
// Retain a meridian when returning to orbit. At exactly either pole it is undefined.
const polarLimit = 89.9999;

function wrap(degrees: number): number {
  return degrees - 360 * Math.ceil((degrees - 180) / 360);
}

function place(view: View, at: Offset): GeoPoint | null {
  const degrees = 180 / (Math.PI * view.pixelsPerRadian);
  const latitude = view.camera.target.latitude - at.y * degrees;
  const east = at.x * degrees;
  if (Math.abs(latitude) > 90 || Math.abs(east) > 180) return null;
  return { latitude, longitude: wrap(view.camera.target.longitude + east) };
}

/** Keep the ground under `from` under `to`, including when a moving pinch
 * reaches a zoom limit. The angle each pixel covers scales with altitude. */
function move(view: View, from: Offset, to: Offset, factor = 1): GlobeCamera {
  const { camera, pixelsPerRadian, minDistance, maxDistance } = view;
  const altitude = camera.distance - 1;
  const distance = Math.min(maxDistance, Math.max(minDistance, 1 + altitude / factor));
  const ratio = (distance - 1) / altitude;
  const degrees = 180 / (Math.PI * pixelsPerRadian);
  const latitude = camera.target.latitude + (to.y * ratio - from.y) * degrees;
  return {
    distance,
    target: {
      longitude: wrap(camera.target.longitude + (from.x - to.x * ratio) * degrees),
      latitude: Math.max(-polarLimit, Math.min(polarLimit, latitude)),
    },
  };
}

function consume(event: Event): void {
  event.preventDefault();
  event.stopImmediatePropagation();
}

function offset(canvas: HTMLCanvasElement, view: View, event: MouseEvent): Offset {
  const { left, top } = canvas.getBoundingClientRect();
  return { x: event.clientX - left - view.originX, y: event.clientY - top - view.originY };
}

function separation(a: Offset, b: Offset): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function midpoint(a: Offset, b: Offset): Offset {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function pointers(canvas: HTMLCanvasElement, input: FlatInput, listen: AddEventListenerOptions) {
  const touches = new Map<number, Offset>();
  let dragged = false;
  canvas.addEventListener(
    'pointerdown',
    (event) => {
      const view = input.view();
      if (!view) return;
      consume(event);
      if (event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture(event.pointerId);
      touches.set(event.pointerId, offset(canvas, view, event));
      dragged = touches.size > 1;
    },
    listen,
  );

  canvas.addEventListener(
    'pointermove',
    (event) => {
      const from = touches.get(event.pointerId);
      if (!from) return;
      consume(event);
      const view = input.view();
      if (!view) {
        touches.clear();
        return;
      }
      const to = offset(canvas, view, event);
      if (!dragged && separation(from, to) < slop) return;
      dragged = true;
      touches.set(event.pointerId, to);
      const [first, second] = touches.values();
      const other = first === to ? second : first;
      if (!other) {
        input.move(move(view, from, to));
      } else if (touches.size === 2) {
        const before = Math.max(1, separation(from, other));
        const factor = Math.max(1, separation(to, other)) / before;
        input.move(move(view, midpoint(from, other), midpoint(to, other), factor));
      }
    },
    listen,
  );

  function release(event: PointerEvent): void {
    const from = touches.get(event.pointerId);
    if (!from) return;
    consume(event);
    touches.delete(event.pointerId);
    const view = input.view();
    if (!view || dragged || event.type !== 'pointerup') return;
    const to = offset(canvas, view, event);
    if (separation(from, to) < slop) input.pick(place(view, to));
  }
  canvas.addEventListener('pointerup', release, listen);
  canvas.addEventListener('pointercancel', release, listen);
  canvas.addEventListener('lostpointercapture', release, listen);
  return () => {
    for (const id of touches.keys()) {
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }
    touches.clear();
  };
}

const keys = new Map<string, [number, number, number]>([
  ['ArrowLeft', [60, 0, 1]],
  ['ArrowRight', [-60, 0, 1]],
  ['ArrowUp', [0, 60, 1]],
  ['ArrowDown', [0, -60, 1]],
  ['+', [0, 0, 1.5]],
  ['=', [0, 0, 1.5]],
  ['-', [0, 0, 1 / 1.5]],
]);

/** Claim flat gestures before OrbitControls and the sphere's ray picker.
 * A gesture started on the globe is still released by the globe. */
export function installFlatInput(canvas: HTMLCanvasElement, input: FlatInput): () => void {
  const controller = new AbortController();
  const listen = { capture: true, passive: false, signal: controller.signal };
  const release = pointers(canvas, input, listen);
  canvas.addEventListener(
    'wheel',
    (event) => {
      const view = input.view();
      if (!view) return;
      consume(event);
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        input.move(move(view, centre, { x: -event.deltaX * unit, y: 0 }));
        return;
      }
      const at = offset(canvas, view, event);
      const factor = Math.exp(-event.deltaY * unit * (event.ctrlKey ? 0.01 : 0.0015));
      input.move(move(view, at, at, factor));
    },
    listen,
  );
  canvas.addEventListener(
    'keydown',
    (event) => {
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      const command = keys.get(event.key);
      const view = input.view();
      if (!command || !view) return;
      consume(event);
      const [x, y, factor] = command;
      input.move(move(view, centre, { x, y }, factor));
    },
    listen,
  );
  return () => {
    controller.abort();
    release();
  };
}
