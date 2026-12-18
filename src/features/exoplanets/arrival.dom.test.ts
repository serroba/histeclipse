// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { holdStar } from '../../ui/starArrival';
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
