import { Euler, Quaternion } from 'three';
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

export function figureControls(
  field: HTMLElement,
  draw: () => void,
): {
  range: HTMLElement;
  slider: HTMLInputElement;
  spin: Quaternion;
  travel: (target: number) => void;
  stop: () => void;
  describe: (text: string) => void;
} {
  const spin = new Quaternion();
  const slider = element('input', {
    type: 'range',
    min: '0',
    max: '180',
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
    slider.value = String(Math.min(180, Math.max(0, value)));
    if (slider.valueAsNumber === 0) spin.identity();
    draw();
  }
  function travel(target: number) {
    stop();
    const start = performance.now(),
      from = slider.valueAsNumber;
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / (650 + Math.abs(target - from) * 7)));
      update(from + (target - from) * t * t * (3 - 2 * t));
      frame = t < 1 ? requestAnimationFrame(tick) : 0;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) tick(Infinity);
    else frame = requestAnimationFrame(tick);
  }
  const buttons = ['From Earth', '3D stars', 'Milky Way'].map((text, i) => {
    const button = element('button', { type: 'button', 'data-stop': String(i * 90) }, text);
    button.addEventListener('click', () => {
      travel(i * 90);
    });
    return button;
  });
  const range = element('div', { class: 'figure-range' }, element('div', {}, ...buttons), slider);
  slider.addEventListener('input', () => {
    stop();
    update(slider.valueAsNumber);
  });
  gestures(
    field,
    stop,
    (delta) => {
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
  function describe(text: string) {
    slider.setAttribute('aria-valuetext', text);
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(Math.round(slider.valueAsNumber / 90) === i));
    });
  }
  return { range, slider, spin, travel, stop, describe };
}
