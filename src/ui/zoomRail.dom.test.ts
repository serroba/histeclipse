// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';

import { distanceAt, railScale } from './railScale';
import { createZoomRail } from './zoomRail';

function setup() {
  const onZoom = vi.fn();
  const onEarth = vi.fn();
  const onInterior = vi.fn();
  const rail = createZoomRail({
    onInterior,
    onZoom,
    onEarth,
    onOrbits: vi.fn(),
    onSpacecraft: vi.fn(),
    onWhyHere: vi.fn(),
  });
  const slider = rail.root.querySelector('input');
  if (!slider) throw new Error('Missing distance slider');
  const input = (value: number) => {
    slider.value = String(value);
    slider.dispatchEvent(new Event('input'));
  };
  rail.render({ body: 'earth', near: 1.05, distance: 3 });
  return { rail, slider, input, onZoom, onEarth, onInterior };
}

it('snaps a tap beside the horizon but follows small drags and key presses there', () => {
  const { rail, slider, input, onZoom } = setup();
  const scale = railScale('earth', 1.05);
  slider.dispatchEvent(new PointerEvent('pointerdown', { button: 0 }));
  input(990);
  expect(onZoom).toHaveBeenLastCalledWith(scale.far, 'instant');
  slider.dispatchEvent(new PointerEvent('pointermove'));
  input(991);
  expect(onZoom).toHaveBeenLastCalledWith(distanceAt(0.991, scale), 'instant');
  rail.render({ body: 'earth', near: 1.05, distance: scale.far });
  expect(slider.value).toBe('991');
  expect(rail.root.hasAttribute('data-galaxies')).toBe(false);
  slider.dispatchEvent(new PointerEvent('lostpointercapture'));
  expect(slider.value).toBe('1000');
  expect(rail.root.hasAttribute('data-galaxies')).toBe(true);
  input(999);
  expect(onZoom).toHaveBeenLastCalledWith(distanceAt(0.999, scale), 'instant');
});

it('keeps the glide for named stops and both step buttons', () => {
  const { rail, onZoom } = setup();
  rail.root.querySelector<HTMLButtonElement>('.zoom-stop')?.click();
  expect(onZoom).toHaveBeenCalledWith(3);
  for (const step of rail.root.querySelectorAll<HTMLButtonElement>('.zoom-parts > .zoom-step'))
    step.click();
  expect(onZoom).toHaveBeenCalledTimes(3);
  expect(onZoom.mock.calls[1]).toEqual([1.05]);
  expect(onZoom.mock.calls[2]).toEqual([expect.any(Number)]);
});

it('offers a way home from the Moon and keeps layer controls when the slider hides', () => {
  const { rail, onEarth, slider } = setup();
  rail.render({ body: 'moon', near: 1.05, distance: 3 });
  expect(slider.getAttribute('aria-valuetext')).toContain('from the Moon');
  rail.root.querySelector<HTMLButtonElement>('.zoom-home')?.click();
  expect(onEarth).toHaveBeenCalledOnce();
  rail.render(null);
  expect(rail.root.hidden).toBe(true);
  rail.setLayers(true);
  rail.setOrbits(true, true);
  rail.setSpacecraft(true, false);
  rail.setWhyHere(true, true);
  expect(rail.root.hidden).toBe(false);
  expect(rail.root.querySelectorAll('.rail-icons [aria-pressed="true"]')).toHaveLength(2);
});

it('crosses the surface on an extra zoom step only on Earth', () => {
  const { rail, onInterior } = setup();
  const zoom = rail.root.querySelector<HTMLButtonElement>('[aria-label="Zoom in"]');
  const inside = rail.root.querySelector<HTMLButtonElement>('.zoom-inside');
  zoom?.click();
  expect(onInterior).not.toHaveBeenCalled();
  expect(inside?.hidden).toBe(true);
  const near = { body: 'earth', distance: 1.05, near: 1.05 } as const;
  rail.render({ ...near, distance: 1.5 });
  expect(inside?.hidden).toBe(false);
  inside?.click();
  expect(onInterior).toHaveBeenCalledOnce();
  rail.render({ ...near, distance: 3 });
  expect(inside?.hidden).toBe(true);
  rail.render(near);
  zoom?.click();
  expect(onInterior).toHaveBeenCalledTimes(2);
  rail.render({ ...near, away: true });
  expect(inside?.hidden).toBe(true);
  rail.render({ ...near, body: 'moon' });
  expect(inside?.hidden).toBe(true);
  zoom?.click();
  expect(onInterior).toHaveBeenCalledTimes(2);
});

it('reports the active arm as the distance reference after switching between arms', () => {
  const { rail, slider } = setup();
  for (const point of ['Outer arm', 'Perseus arm']) {
    rail.render({ body: 'earth', near: 1.05, distance: 1e14, point });
    expect(slider.getAttribute('aria-valuetext')).toContain('from ' + point);
    expect(rail.root.querySelector('.zoom-readout')?.textContent).not.toContain(point);
  }
});
