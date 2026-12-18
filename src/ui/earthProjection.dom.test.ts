// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';

import { createEarthProjection } from './earthProjection';

function setup() {
  const change = vi.fn<(flat: number, immediate: boolean) => void>();
  const { root, render } = createEarthProjection(change);
  const globe = root.querySelector<HTMLButtonElement>('[aria-label="Globe"]');
  const map = root.querySelector<HTMLButtonElement>('[aria-label="Map"]');
  const slider = root.querySelector('input');
  if (!globe || !map || !slider) throw new Error('Missing projection controls');
  return { root, render, change, globe, map, slider };
}

it('shows the target and tracks progress when a flight reverses', () => {
  const { root, render, change, globe, map, slider } = setup();
  expect(root.getAttribute('aria-label')).toBe('Earth projection');
  expect(globe.getAttribute('aria-pressed')).toBe('true');
  expect(slider.getAttribute('aria-valuetext')).toBe('Globe');
  map.click();
  expect(change).toHaveBeenLastCalledWith(1, false);
  render(0.456, 1);
  expect(slider.value).toBe('46');
  expect(slider.getAttribute('aria-valuetext')).toBe('46% flat');
  expect(map.getAttribute('aria-pressed')).toBe('true');
  globe.click();
  expect(change).toHaveBeenLastCalledWith(0, false);
  render(0.3, 0);
  expect(slider.value).toBe('30');
  expect(map.getAttribute('aria-pressed')).toBe('false');
  render(1, 1);
  expect(slider.getAttribute('aria-valuetext')).toBe('Map');
});

it('follows the pointer directly, settling to the nearest end only on release', () => {
  const { slider, change } = setup();
  slider.value = '62';
  slider.dispatchEvent(new Event('input'));
  slider.value = '23';
  slider.dispatchEvent(new Event('input'));
  slider.dispatchEvent(new Event('change'));
  slider.value = '77';
  slider.dispatchEvent(new Event('pointerdown'));
  slider.dispatchEvent(new Event('pointercancel'));
  expect(change.mock.calls).toEqual([
    [0.62, true],
    [0.23, true],
    [0, false],
    [0.77, true],
    [1, false],
  ]);
});

it('holds a moving fold on contact and resumes once on release', () => {
  const { render, slider, change } = setup();
  render(0.39, 1);
  slider.dispatchEvent(new Event('pointerdown'));
  slider.dispatchEvent(new Event('pointerup'));
  slider.dispatchEvent(new Event('change'));
  expect(change.mock.calls).toEqual([
    [0.39, true],
    [0, false],
  ]);
});

it('allows keyboard exploration, snapping on Enter or blur without hijacking Tab', () => {
  const { slider, change, render } = setup();
  const press = (key: string) =>
    slider.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
  render(0.5, 0.5);
  expect(press('ArrowRight')).toBe(false);
  press('ArrowUp');
  press('Enter');
  expect(press('Tab')).toBe(true);
  slider.dispatchEvent(new Event('blur'));
  expect(change.mock.calls).toEqual([
    [0.6, true],
    [0.7, true],
    [1, false],
  ]);
  render(0.5, 0.5);
  press('ArrowLeft');
  press('ArrowDown');
  slider.dispatchEvent(new Event('blur'));
  expect(change.mock.calls.slice(-3)).toEqual([
    [0.4, true],
    [0.3, true],
    [0, false],
  ]);
});
