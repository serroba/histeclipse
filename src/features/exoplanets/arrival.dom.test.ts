// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { holdStar } from '../../ui/starArrival';
import { PerspectiveCamera } from 'three';
import { entryCamera, starlight } from './camera';
import { flightRadius } from './passage';
import { arrival } from './arrival';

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
