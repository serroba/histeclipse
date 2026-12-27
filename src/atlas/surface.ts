import type { GlobeCamera } from '../state/viewState';
import { element } from '../ui/dom';
import { createFold, type Fold } from './fold';
import { paint } from './relief';
import {
  clusters,
  frame,
  mapStep,
  move,
  wrap,
  whole,
  type Viewport,
  type RecordPin,
} from './world';

function terrain(base: string, caption: HTMLElement, redraw: () => void) {
  let current: number | null | undefined;
  let image: HTMLCanvasElement | null = null;
  let previous: HTMLCanvasElement | null = null;
  function get(ma: number) {
    const step = mapStep(ma);
    if (step === current) return image;
    current = step;
    image = null;
    if (step === null) {
      previous = null;
      caption.textContent =
        'No reconstructed geography this far back. Positions use modern locations where noted.';
      return null;
    }
    caption.textContent = 'Loading reconstructed geography…';
    paint(`${base}data/paleodem/${String(step)}.webp`, 1440, 720).then(
      (picture) => {
        if (current !== step) return;
        image = previous = picture;
        caption.textContent = `PALEOMAP · ${step === 0 ? 'present day' : String(step) + ' Ma'} · 5-million-year steps`;
        redraw();
      },
      () => {
        if (current !== step) return;
        previous = null;
        redraw();
        caption.textContent = 'Geography unavailable. The grid still shows find locations.';
      },
    );
    return null;
  }
  // Only the backdrop may use a pending age's predecessor. Folding Earth
  // must always use the requested reconstruction.
  return { get, backdrop: () => previous };
}

function background(canvas: HTMLCanvasElement, v: Viewport, image: HTMLCanvasElement | null): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const scale = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = v.width * scale;
  canvas.height = v.height * scale;
  ctx.scale(scale, scale);
  const { width, height, left, top } = frame(v);
  const edge = Math.max(0, (v.width - width) / 2);
  ctx.beginPath();
  ctx.rect(edge, top, v.width - 2 * edge, height);
  ctx.clip();
  for (const x of [left - width, left, left + width]) {
    ctx.fillStyle = '#112539';
    ctx.fillRect(x, top, width, height);
    if (image) ctx.drawImage(image, x, top, width, height);
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      ctx.moveTo(x + (i * width) / 12, top);
      ctx.lineTo(x + (i * width) / 12, top + height);
      if (i <= 6) {
        ctx.moveTo(x, top + (i * height) / 6);
        ctx.lineTo(x + width, top + (i * height) / 6);
      }
    }
    ctx.strokeStyle = 'rgba(200,232,255,.13)';
    ctx.stroke();
  }
}

function navigation(
  stage: HTMLElement,
  shift: (x: number, y: number, factor: number) => void,
): void {
  let drag: { x: number; y: number } | null = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.target instanceof HTMLButtonElement) return;
    stage.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY };
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || !stage.hasPointerCapture(e.pointerId)) return;
    shift(e.clientX - drag.x, e.clientY - drag.y, 1);
    drag = { x: e.clientX, y: e.clientY };
  });
  stage.addEventListener('lostpointercapture', () => {
    drag = null;
  });
  stage.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      shift(0, 0, e.deltaY < 0 ? 1.25 : 0.8);
    },
    { passive: false },
  );
  const keys = new Map<string, [number, number, number]>([
    ['ArrowLeft', [60, 0, 1]],
    ['ArrowRight', [-60, 0, 1]],
    ['ArrowUp', [0, 60, 1]],
    ['ArrowDown', [0, -60, 1]],
    ['+', [0, 0, 2]],
    ['-', [0, 0, 0.5]],
  ]);
  stage.addEventListener('keydown', (e) => {
    const offset = keys.get(e.key);
    if (!offset) return;
    e.preventDefault();
    e.stopPropagation();
    shift(...offset);
  });
}

export interface Surface {
  stage: HTMLElement;
  camera: () => GlobeCamera;
  enter: (camera: GlobeCamera, animate: boolean) => void;
  leave: (done: () => void) => void;
  cancel: () => void;
  zoom: (factor: number) => void;
  reset: () => void;
  locate: (pin: RecordPin) => void;
  show: (age: number, pins: RecordPin[], id: string | null) => void;
}
function stageFor(canvas: HTMLCanvasElement, dots: HTMLElement) {
  return element(
    'div',
    {
      class: 'atlas-stage',
      role: 'group',
      tabindex: '0',
      'aria-label': 'Fossil locations. Arrow keys pan, plus and minus zoom.',
    },
    canvas,
    dots,
  );
}
function drawPins(
  dots: HTMLElement,
  records: RecordPin[],
  view: Viewport,
  picked: string | null,
  choose: (pins: RecordPin[]) => void,
) {
  dots.replaceChildren(
    ...clusters(records, view, picked).map((group) => {
      const pin = group.records[0];
      if (!pin) throw new Error('Empty fossil cluster');
      const count = group.records.length;
      const dot = element(
        'button',
        {
          type: 'button',
          class: 'atlas-pin',
          tabindex: '-1',
          'aria-label': count > 1 ? `Inspect ${String(count)} records near ${pin.name}` : pin.name,
          'data-selected': String(pin.id === picked),
          'data-lineage': String(pin.lineage === true),
        },
        count > 1 ? String(count) : '',
      );
      dot.style.left = String(group.x) + 'px';
      dot.style.top = String(group.y) + 'px';
      dot.addEventListener('click', () => {
        choose(group.records);
      });
      return dot;
    }),
  );
}
/** A selected beacon only belongs on the central meridian while it is in focus. */
function centred(view: Viewport, pin: RecordPin | undefined) {
  return pin && Math.abs(wrap(pin.point.longitude - view.longitude)) < 1e-6 ? pin : undefined;
}
function returnToGlobe(
  view: Viewport,
  image: HTMLCanvasElement | null,
  pin: RecordPin | undefined,
  fold: Fold,
  done: () => void,
): void {
  if (!image) {
    fold.cancel();
    done();
    return;
  }
  fold.start(image, view.longitude, centred(view, pin), done, view);
}

// Match north-south pixels per radian at the camera target, where the globe
// is one Earth radius closer than its centre. The free camera has a 40° lens.
function fromCamera(stage: HTMLElement, { distance, target }: GlobeCamera): Viewport {
  const { clientWidth: width, clientHeight: height } = stage;
  const narrow = Math.min(window.innerWidth, window.innerHeight);
  const focal = narrow / (2 * Math.tan(Math.PI / 9));
  const pixels = focal / Math.max(0.001, distance - 1);
  const zoom = Math.min(
    16,
    Math.max(1, (2 * Math.PI * pixels) / Math.max(1, Math.min(width, 2 * height))),
  );
  return { width, height, ...target, zoom };
}

export function surface(
  base: string,
  caption: HTMLElement,
  choose: (pins: RecordPin[]) => void,
): Surface {
  const canvas = element('canvas', { 'aria-hidden': 'true' });
  const dots = element('div', { class: 'atlas-dots' });
  const stage = stageFor(canvas, dots);
  const fold = createFold(stage);
  let opening = false;
  let distance = 3.2;
  const selected = () => records.find((pin) => pin.id === picked);
  function cancel(): void {
    opening = false;
    fold.cancel();
  }
  let view: Viewport = { ...whole, width: 0, height: 0 };
  let ma = 0;
  let records: RecordPin[] = [];
  let picked: string | null = null;
  const relief = terrain(base, caption, draw);
  function draw(): void {
    const width = stage.clientWidth,
      height = stage.clientHeight;
    if (!width || !height) return;
    view = move({ ...view, width, height }, 0, 0);
    const image = relief.get(ma);
    background(canvas, view, relief.backdrop());
    drawPins(dots, records, view, picked, choose);
    if (opening && image) {
      opening = false;
      fold.start(image, view.longitude, centred(view, selected()), undefined, view);
    }
  }
  function shift(x: number, y: number, factor: number): void {
    cancel();
    const previous = view.zoom;
    view = move(view, x, y, previous * factor);
    if (previous !== view.zoom)
      distance = view.zoom === 1 ? 3.2 : 1 + ((distance - 1) * previous) / view.zoom;
    draw();
  }
  navigation(stage, shift);
  new ResizeObserver(draw).observe(stage);
  return {
    stage,
    cancel,
    camera: () => ({ target: { latitude: view.latitude, longitude: view.longitude }, distance }),
    enter(camera, animate) {
      distance = camera.distance;
      view = fromCamera(stage, camera);
      opening = animate;
      draw();
    },
    leave(done) {
      returnToGlobe(view, relief.get(ma), selected(), fold, done);
    },
    zoom: shift.bind(null, 0, 0),
    reset() {
      cancel();
      distance = 3.2;
      view = { ...view, ...whole };
      draw();
    },
    locate(pin: RecordPin) {
      cancel();
      view = fromCamera(stage, { target: pin.point, distance });
      draw();
    },
    show(age: number, pins: RecordPin[], id: string | null) {
      if (ma !== age || picked !== id) cancel();
      ma = age;
      records = pins;
      picked = id;
      draw();
    },
  };
}
