import { Euler, Quaternion } from 'three';
import { figureStops, stopIndex, UNIVERSE } from './figureScale';
import { element } from '../../ui/dom';

function gestures(
  field: HTMLElement,
  stop: () => void,
  zoom: (delta: number) => void,
  orbit: (x: number, y: number) => void,
) {
  const pointers = new Map<number, PointerEvent>();
  let moved = false;
  const span = () => {
    const [a, b] = pointers.values();
    return a && b ? Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) : 0;
  };
  field.addEventListener('pointerdown', (e) => {
    stop();
    moved = pointers.size > 0;
    pointers.set(e.pointerId, e);
    if (e.target === field) field.setPointerCapture(e.pointerId);
  });
  field.addEventListener('pointermove', (e) => {
    const last = pointers.get(e.pointerId);
    if (!last) return;
    const dx = e.clientX - last.clientX,
      dy = e.clientY - last.clientY;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true;
    field.setPointerCapture(e.pointerId);
    const before = span();
    pointers.set(e.pointerId, e);
    if (before) zoom(76 * Math.log(before / span()));
    else orbit(dx, dy);
  });
  for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    field.addEventListener(kind, (e) => {
      if (e.type !== 'lostpointercapture' || e.target === field) pointers.delete(e.pointerId);
    });
  }
  field.addEventListener(
    'click',
    (e) => {
      if (moved && e.detail > 0) e.stopImmediatePropagation();
    },
    true,
  );
  field.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      stop();
      zoom(e.deltaY * (e.deltaMode === 0 ? 0.13 : 3));
    },
    { passive: false },
  );
}

interface Controls {
  range: HTMLElement;
  slider: HTMLInputElement;
  spin: Quaternion;
  travel: (target: number, done?: () => void) => void;
  stop: () => void;
  describe: (text: string) => void;
}

function navigate(
  field: HTMLElement,
  slider: HTMLInputElement,
  spin: Quaternion,
  stop: () => void,
  update: (value: number) => void,
  visit: (start: boolean) => boolean,
) {
  let inward = 0;
  let last = 0;
  let landed = false;
  field.addEventListener('pointerdown', () => {
    landed = false;
  });
  gestures(
    field,
    stop,
    (delta) => {
      const now = performance.now();
      if (now - last > 300 || delta > 0) {
        inward = 0;
        landed = false;
      }
      last = now;
      // One fast pinch back from the universe should neither erase the
      // rotation nor accidentally launch a flight past the selected star.
      if (landed) return;
      if (slider.valueAsNumber > 90 && slider.valueAsNumber + delta <= 90 && visit(false)) {
        landed = true;
        update(90);
        return;
      }
      if (delta < 0 && slider.valueAsNumber <= 90) {
        inward -= delta;
        if (visit(inward > 12)) {
          if (inward > 12) inward = 0;
          return;
        }
      }
      update(slider.valueAsNumber + delta);
    },
    (dx, dy) => {
      if (slider.valueAsNumber === 0) return;
      spin
        .multiply(new Quaternion().setFromEuler(new Euler(-dy * 0.008, -dx * 0.008, 0)))
        .normalize();
      update(slider.valueAsNumber);
    },
  );
}
export function figureControls(
  field: HTMLElement,
  draw: () => void,
  visit: (start: boolean) => boolean,
): Controls {
  const spin = new Quaternion();
  const slider = element('input', {
    type: 'range',
    min: '0',
    max: String(UNIVERSE),
    step: '0.1',
    value: '0',
    'aria-label': 'Viewing scale',
  });
  let frame = 0;
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function update(value: number) {
    slider.value = String(Math.min(UNIVERSE, Math.max(0, value)));
    if (slider.valueAsNumber === 0) spin.identity();
    draw();
  }
  function travel(target: number, done?: () => void) {
    stop();
    const start = performance.now(),
      from = slider.valueAsNumber;
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / (650 + Math.abs(target - from) * 7)));
      update(from + (target - from) * t * t * (3 - 2 * t));
      frame = t < 1 ? requestAnimationFrame(tick) : 0;
      if (t === 1) done?.();
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) tick(Infinity);
    else frame = requestAnimationFrame(tick);
  }
  const buttons = figureStops.map(({ label: text, value }) => {
    const button = element('button', { type: 'button', 'data-stop': String(value) }, text);
    button.addEventListener('click', () => {
      travel(value);
    });
    return button;
  });
  const range = element('div', { class: 'figure-range' }, element('div', {}, ...buttons), slider);
  slider.addEventListener('input', () => {
    stop();
    update(slider.valueAsNumber);
  });
  navigate(field, slider, spin, stop, update, visit);
  function describe(text: string) {
    slider.setAttribute('aria-valuetext', text);
    const current = stopIndex(slider.valueAsNumber);
    const first = Math.max(0, Math.min(buttons.length - 3, current - 1));
    buttons.forEach((button, i) => {
      button.hidden = i < first || i >= first + 3;
      button.setAttribute('aria-pressed', String(current === i));
    });
  }
  return { range, slider, spin, travel, stop, describe };
}
