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
    expect(rail.root.querySelector('.zoom-reading')?.textContent).not.toContain(point);
  }
});

it('puts the Milky Way stop where the Galaxy says, and lets the Galaxy take the way there (#2331)', () => {
  const { rail, onZoom } = setup();
  const stop = () =>
    [...rail.root.querySelectorAll<HTMLButtonElement>('.zoom-stop')].find(
      (button) => button.textContent === 'Milky Way',
    );
  // Until the Galaxy says, the stop is at its nearest and zooms as any other.
  stop()?.click();
  expect(onZoom).toHaveBeenLastCalledWith(2.3e14);
  const arrive = vi.fn(() => true);
  rail.setGalaxyStop({ distance: 4e14, arrive });
  expect(railScale('earth', 1.05, undefined, 4e14).galaxy).toBe(4e14);
  stop()?.click();
  expect(arrive).toHaveBeenCalledTimes(1);
  expect(onZoom).toHaveBeenCalledTimes(1);
  // The stop is marked from where the Galaxy fills this screen.
  rail.render({ body: 'earth', near: 1.05, distance: 4e14 });
  expect(stop()?.getAttribute('aria-pressed')).toBe('true');
  // The Galaxy leaves it to the rail: round another body, say.
  arrive.mockReturnValue(false);
  stop()?.click();
  expect(onZoom).toHaveBeenLastCalledWith(4e14);
  // Told the same again, the rail keeps its stops; other stops are the rail's own.
  const before = stop();
  rail.setGalaxyStop({ distance: 4e14, arrive });
  expect(stop()).toBe(before);
  rail.root.querySelector<HTMLButtonElement>('.zoom-stop')?.click();
  expect(onZoom).toHaveBeenLastCalledWith(3);
  expect(arrive).toHaveBeenCalledTimes(2);
});

it('measures the Milky Way stop in the radii of the body in focus, never nearer than its nearest', () => {
  expect(railScale('earth', 1.05, undefined, 1e14).galaxy).toBe(2.3e14);
  const moon = railScale('moon', 1.05, undefined, 4e14);
  expect(moon.galaxy * (moon.radiusKm / 6378.137)).toBeCloseTo(4e14, -3);
});

it('offers the way out beside − only where the next stop out is the one it leads to (#2337)', () => {
  const { rail } = setup();
  const go = vi.fn();
  const way = () => rail.root.querySelector<HTMLButtonElement>('.zoom-way-out');
  const at = (distance: number, body: 'earth' | 'moon' = 'earth') => {
    rail.render({ body, near: 1.05, distance });
    return way()?.hidden;
  };
  // With no way given, none is offered, even at the Milky Way stop.
  expect(at(2.3e14)).toBe(true);
  rail.setWayOut({ label: 'Beyond the Milky Way', title: 'Out', until: 5e14, go });
  expect(way()?.hidden).toBe(false);
  expect(way()?.textContent).toBe('Beyond the Milky Way');
  // After −, where the keyboard finds it on the way out.
  expect(way()?.previousElementSibling?.getAttribute('aria-label')).toBe('Zoom out');
  // Among the stars, at 1,000 light-years, the next stop out is the Milky Way itself.
  expect(at(1.485e12)).toBe(true);
  // From where the Milky Way stop is marked, out to where the view is already beyond.
  expect(at(2.3e14 * 0.7)).toBe(false);
  expect(at(5e14)).toBe(false);
  expect(at(5.1e14)).toBe(true);
  expect(at(1.6e16)).toBe(true);
  // Round the Moon the rail counts in its radii: the same place, in Earth's.
  const moon = railScale('moon', 1.05);
  expect(at(moon.galaxy, 'moon')).toBe(false);
  expect(at(moon.galaxy / 100, 'moon')).toBe(true);
  // The stop moves out where panels leave less room, and the offer with it, but never past where
  // the Galaxy is whole: a link from another screen shows it so, short of this one's stop (#2429).
  rail.setGalaxyStop({ distance: 4.6e14, arrive: () => false });
  const marked = () => rail.root.querySelector('.zoom-stop[aria-pressed="true"]')?.textContent;
  expect(at(2.2e14)).toBe(true);
  expect(marked()).toBe('Nearby stars');
  expect(at(2.3e14)).toBe(false);
  expect(marked()).toBe('Milky Way');
  expect(at(4.6e14)).toBe(false);
  way()?.click();
  expect(go).toHaveBeenCalledTimes(1);
  // On a craft the rail keeps only the way back; with no zoom, nothing.
  rail.render({ body: 'earth', near: 1.05, distance: 4.6e14, away: true });
  expect(way()?.hidden).toBe(true);
  expect(at(4.6e14)).toBe(false);
  rail.render(null);
  expect(way()?.hidden).toBe(true);
  expect(at(4.6e14)).toBe(false);
  rail.setWayOut(null);
  expect(way()?.hidden).toBe(true);
});

it('writes the distance in the track, beside the knob, and moves it with the knob (#2337)', () => {
  const { rail, slider } = setup();
  const reading = rail.root.querySelector<HTMLElement>('.zoom-reading');
  expect(reading?.parentElement).toBe(slider.parentElement);
  expect(reading?.textContent).toBe('19,000 km');
  expect(reading?.hidden).toBe(false);
  const track = slider.parentElement;
  if (!track) throw new Error('No track');
  Object.defineProperty(track, 'clientHeight', { value: 300, configurable: true });
  rail.setGalaxyStop({ distance: 4e14, arrive: () => false });
  rail.render({ body: 'earth', near: 1.05, distance: 3 });
  const near = reading?.style.top;
  rail.render({ body: 'earth', near: 1.05, distance: 4e14 });
  expect(reading?.style.top).not.toBe(near);
  expect(reading?.style.getPropertyValue('--name-width')).toMatch(/px$/);
  rail.render({ body: 'earth', near: 1.05, distance: 3, away: true });
  expect(reading?.hidden).toBe(true);
});
