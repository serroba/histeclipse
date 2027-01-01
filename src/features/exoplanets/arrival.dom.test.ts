// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { holdStar } from '../../ui/starArrival';
import { PerspectiveCamera } from 'three';
import { entryCamera, starlight, orbitCamera } from './camera';
import { sightOf } from './sight';
import { flightRadius } from './passage';
import { arrival, recede } from './arrival';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function landing() {
  const stage = document.createElement('dialog');
  const field = document.createElement('div');
  field.className = 'exo-field';
  field.getBoundingClientRect = () => new DOMRect(300, 60, 800, 600);
  stage.append(field);
  const release = vi.fn();
  holdStar(document, { x: 520, y: 400, release });
  const flight = arrival(stage);
  if (!flight) throw new Error('Missing flight');
  return { stage, field, release, flight };
}

it('aligns both stars and releases the map only after the arrival animation', () => {
  vi.useFakeTimers();
  const { stage, release, flight } = landing();
  flight.reveal();
  expect(stage.style.getPropertyValue('--from-star-x')).toBe('-180px');
  expect(stage.style.getPropertyValue('--from-star-y')).toBe('40px');
  vi.advanceTimersByTime(100);
  expect(stage.classList.contains('approaching')).toBe(false);
  expect(stage.classList.contains('arriving')).toBe(true);
  expect(release).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1100);
  expect(release).toHaveBeenCalledOnce();
  expect(stage.classList.contains('arriving')).toBe(false);
  flight.finish();
  expect(release).toHaveBeenCalledOnce();
});

it('ends the zoom that came from the map, and hears the next once it has landed', () => {
  vi.useFakeTimers();
  const { stage, field, flight } = landing();
  const zoomed = vi.fn();
  field.addEventListener('wheel', zoomed);
  const wheel = () => field.dispatchEvent(new Event('wheel', { bubbles: true, cancelable: true }));
  flight.reveal();
  expect(wheel()).toBe(false);
  expect(zoomed).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1200);
  expect(stage.classList.contains('arriving')).toBe(false);
  expect(wheel()).toBe(true);
  expect(zoomed).toHaveBeenCalledOnce();
});

it('releases a missing host immediately and never revives a cancelled flight', () => {
  vi.useFakeTimers();
  const missing = landing();
  missing.field.hidden = true;
  missing.flight.reveal();
  expect(missing.release).toHaveBeenCalledOnce();
  const closed = landing();
  closed.flight.reveal();
  closed.flight.finish();
  vi.advanceTimersByTime(1200);
  expect(closed.release).toHaveBeenCalledOnce();
  expect(closed.stage.className).toBe('');
});

it.each([1, 0.18])(
  'matches the disc of radius %s to the last flight frame before settling',
  (radius) => {
    const stage = document.createElement('dialog');
    stage.className = 'exo-stage approaching arriving from-space';
    const field = document.createElement('div');
    stage.append(field);
    Object.defineProperties(stage, { clientWidth: { value: 390 }, clientHeight: { value: 840 } });
    Object.defineProperty(field, 'clientHeight', { value: 480 });
    const camera = new PerspectiveCamera(38, 390 / 480);
    camera.position.z = 4.5;
    const dolly = entryCamera(field);
    starlight(field, dolly.view(camera, radius), radius);
    const limb = () => Number.parseFloat(field.style.getPropertyValue('--limb'));
    expect(limb()).toBeCloseTo(flightRadius(390, 840, 1));
    expect(camera.position.z).toBe(4.5);
    stage.classList.remove('approaching', 'arriving');
    starlight(field, dolly.view(camera, radius), radius);
    expect(limb() * 2).toBeGreaterThan(radius === 1 ? 300 : 48);
    starlight(field, camera, 0);
    expect(field.style.getPropertyValue('--limb')).toBe('');
  },
);

it('pulls the rendered disc back to the flight position and cancels a stale return', () => {
  vi.useFakeTimers();
  const { stage, flight, field } = landing();
  stage.classList.add('exo-stage');
  flight.finish();
  const dolly = entryCamera(field);
  const camera = new PerspectiveCamera(38, 1);
  camera.position.z = 4;
  Object.defineProperty(field, 'clientHeight', { value: 480 });
  const close = vi.fn();
  const stop = recede(stage, close);
  expect(dolly.active()).toBe(true);
  vi.advanceTimersByTime(320);
  const middle = dolly.view(camera, 1);
  expect(middle.position.z).toBeGreaterThan(4);
  expect(field.style.translate).toContain('px');
  stop();
  vi.advanceTimersByTime(700);
  expect(close).not.toHaveBeenCalled();
  expect(dolly.active()).toBe(false);
  recede(stage, close);
  vi.advanceTimersByTime(700);
  expect(close).toHaveBeenCalledOnce();
  expect(stage.dataset['recede']).toBeUndefined();
  field.remove();
  recede(stage, close);
  expect(close).toHaveBeenCalledTimes(2);
});

it('crosses the neighbourhood boundary only with a fresh outward gesture', () => {
  const canvas = document.createElement('canvas');
  const back = vi.fn();
  const orbit = orbitCamera(canvas, back);
  const sight = sightOf(
    {
      system: { name: 'Star', parallax: 5, index: 0, hip: 1, planets: [] },
      focus: 'star',
      linear: false,
      outside: 'Constellation',
    },
    1,
  );
  orbit.stand(sight, true, 0);
  function touch(kind: string, gap?: number) {
    const event = new Event(kind);
    const point = (clientX: number) => ({ clientX, clientY: 50 });
    Object.defineProperty(event, 'touches', {
      value: gap !== undefined ? [point(0), point(gap)] : [point(0)],
    });
    canvas.dispatchEvent(event);
  }
  touch('touchstart', 100);
  orbit.camera.position.setLength(sight.limit);
  touch('touchmove', 30);
  expect(back).not.toHaveBeenCalled();
  touch('touchstart');
  touch('touchstart', 100);
  touch('touchmove', 95);
  touch('touchmove', 70);
  touch('touchmove', 40);
  expect(back).toHaveBeenCalledOnce();
  for (const deltaY of [120, 8, -30, 2000, 2000])
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY }));
  expect(back).toHaveBeenCalledTimes(3);
  orbit.dispose();
});
