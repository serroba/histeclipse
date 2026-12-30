// @vitest-environment happy-dom
import { afterEach, it, expect, vi } from 'vitest';
import type { StarPoints } from '../../data/nearbyStars';
import { flight } from './flight';
import { bearings, passage, sunMagnitude } from './passage';

const points: StarPoints = {
  count: 6,
  positions: new Float32Array([10, 0, 0, 8, -1, 1, 16, -1, 1, -2, 2, 0, 8, 20, 0, 0, 0, 12]),
  colours: new Float32Array(18).fill(1),
  absolute: new Float32Array([1, 3, 4, 30, 2, 1]),
};
const target = { hip: 27989, index: 0, name: 'Beacon' };
const names = new Map([
  [1, 'Near'],
  [2, 'Far'],
]);

function drawing() {
  const ctx = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    measureText: () => ({ width: 32 }),
    fillText: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D,
  );
  return ctx;
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

it('looks down the flight axis with north up, even towards the pole', () => {
  expect(Array.from(bearings(points, 0).positions.slice(0, 6))).toEqual([0, 0, 10, 1, 1, 8]);
  expect(bearings(points, 5).positions[17]).toBe(12);
  expect(sunMagnitude(32.61563777)).toBeCloseTo(4.83);
  expect(sunMagnitude(326.1563777)).toBeCloseTo(9.83);
});

it('moves near stars faster, drops stars we pass and arrives at the target', () => {
  const ctx = drawing();
  const canvas = document.createElement('canvas');
  Object.defineProperties(canvas, { clientWidth: { value: 800 }, clientHeight: { value: 600 } });
  const field = passage(canvas, points, 0, names);
  if (!field) throw new Error('Missing field');
  expect(field.distance).toBe(10);
  const positions = (t: number) => {
    ctx.fillRect.mockClear();
    field.draw(t);
    return ctx.fillRect.mock.calls.map(([x, , size]) => Number(x) + Number(size) / 2);
  };
  expect(positions(0)).toEqual([63, 31.5]);
  expect(ctx.fillText).toHaveBeenCalled();
  expect(positions(0.4)).toEqual([126, 42]);
  expect(positions(0.9)).toEqual([72]);
  expect(positions(1)).toEqual([84]);
});

it('pauses, scrubs and resumes to a single arrival, releasing the overlay', () => {
  vi.useFakeTimers();
  drawing();
  const host = document.createElement('main');
  document.body.append(host);
  const arrive = vi.fn();
  const dispose = flight(host, points, names, target, arrive);
  expect(host.inert).toBe(true);
  const pause = document.querySelector('button');
  const seek = document.querySelector('input');
  if (!pause || !seek) throw new Error('Missing controls');
  vi.advanceTimersByTime(180);
  pause.click();
  expect(pause.textContent).toBe('Resume');
  seek.value = '800';
  seek.dispatchEvent(new Event('input'));
  vi.advanceTimersByTime(4000);
  expect(arrive).not.toHaveBeenCalled();
  expect(seek.getAttribute('aria-valuetext')).toBe('8 ly of 10 ly');
  pause.click();
  vi.advanceTimersByTime(2000);
  expect(arrive).toHaveBeenCalledOnce();
  expect(host.inert).toBe(false);
  expect(document.querySelector('canvas')).toBeNull();
  dispose();
});

it('distinguishes estimated distances and cancels without arriving', () => {
  vi.useFakeTimers();
  drawing();
  const host = document.createElement('main');
  const button = document.createElement('button');
  host.append(button);
  document.body.append(host);
  const arrive = vi.fn();
  const stop = flight(host, points, names, target, arrive);
  expect(document.body.textContent).toContain('Approximate distance');
  stop();
  vi.advanceTimersByTime(5000);
  expect(arrive).not.toHaveBeenCalled();
  expect(host.inert).toBe(false);
});

it('can still open the viewer without a 2D context', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const arrive = vi.fn();
  flight(document.body, points, names, target, arrive)();
  expect(arrive).toHaveBeenCalledOnce();
});

it('scrubs the existing observer camera and hands off the final disc on skip', () => {
  vi.useFakeTimers();
  const host = document.createElement('main');
  document.body.append(host);
  const track = { draw: vi.fn(), returnToFigure: vi.fn() };
  const arrive = vi.fn();
  const stop = flight(host, points, names, target, arrive, track);
  expect(document.querySelector('canvas')).toBeNull();
  const slider = document.querySelector('input');
  if (!slider) throw new Error('Missing flight progress');
  slider.value = '500';
  slider.dispatchEvent(new Event('input'));
  expect(track.draw).toHaveBeenLastCalledWith(0.5, 3, undefined);
  document.querySelector<HTMLButtonElement>('.flight-controls button:last-child')?.click();
  expect(track.draw).toHaveBeenLastCalledWith(1, 3, undefined);
  expect(arrive).toHaveBeenCalledOnce();
  stop();
});
