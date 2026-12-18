import { element } from './dom';
import { uiIcon } from './icons';
import './earthProjection.css';

function endpoint(label: 'Globe' | 'Map', activate: () => void): HTMLButtonElement {
  const button = element(
    'button',
    {
      type: 'button',
      'aria-label': label,
      title: label === 'Globe' ? 'Curve Earth into a globe' : 'Flatten Earth into a map',
    },
    uiIcon(label === 'Globe' ? 'globe' : 'map', 19),
    element('span', {}, label),
  );
  button.addEventListener('click', activate);
  return button;
}

/** A direct manipulation of the same Earth. The thumb follows the surface even
 * during a flight, so taking hold of it can reverse that flight at any time. */
export function createEarthProjection(onChange: (flat: number, immediate: boolean) => void): {
  root: HTMLElement;
  render: (progress: number, target: number) => void;
} {
  const globe = endpoint('Globe', () => {
    onChange(0, false);
  });
  const map = endpoint('Map', () => {
    onChange(1, false);
  });
  const slider = element('input', {
    type: 'range',
    min: '0',
    max: '100',
    value: '0',
    'aria-label': 'Earth curvature',
    title: 'Drag between globe and map',
  });
  const root = element(
    'div',
    { class: 'earth-projection', role: 'group', 'aria-label': 'Earth projection' },
    element('div', { class: 'earth-projection-switch' }, globe, slider, map),
  );
  preview(slider, onChange);

  function render(progress: number, target: number): void {
    const percent = Math.round(progress * 100);
    slider.value = String(percent);
    slider.setAttribute(
      'aria-valuetext',
      percent === 0 ? 'Globe' : percent === 100 ? 'Map' : `${String(percent)}% flat`,
    );
    globe.setAttribute('aria-pressed', String(target === 0));
    map.setAttribute('aria-pressed', String(target === 1));
  }
  render(0, 0);
  return { root, render };
}

function preview(
  slider: HTMLInputElement,
  onChange: (flat: number, immediate: boolean) => void,
): void {
  let adjusting = false;
  function settle(): void {
    if (!adjusting) return;
    adjusting = false;
    onChange(Number(slider.value) < 50 ? 0 : 1, false);
  }
  function move(): void {
    adjusting = true;
    onChange(Number(slider.value) / 100, true);
  }
  // Hold a moving fold under the finger, even before dragging. The native
  // change event alone misses a drag that ends where it started.
  slider.addEventListener('pointerdown', move);
  slider.addEventListener('input', move);
  slider.addEventListener('pointerup', settle);
  slider.addEventListener('change', settle);
  slider.addEventListener('pointercancel', settle);
  // A native range fires change on *every* arrow key. Keep the intermediate
  // position until the reader confirms it or moves focus out of the slider.
  slider.addEventListener('blur', settle);
  slider.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') settle();
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    const vertical = getComputedStyle(slider).writingMode === 'vertical-lr';
    const forward =
      event.key === 'ArrowRight' || event.key === (vertical ? 'ArrowDown' : 'ArrowUp');
    event.preventDefault();
    slider.value = String(Math.min(100, Math.max(0, Number(slider.value) + (forward ? 10 : -10))));
    move();
  });
}
