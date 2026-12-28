// @vitest-environment happy-dom
import { PerspectiveCamera, type Points, Scene, type ShaderMaterial } from 'three';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { GaiaStars } from '../../data/gaiaStars';
import { gaiaStars } from './gaiaLayer';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const STARS: GaiaStars = {
  count: 2,
  reach: 10_000,
  positions: new Float32Array([1, 2, 3, 4, 5, 6]),
  absolute: new Float32Array([0, 1]),
  colour: new Float32Array([1, 2]),
  hipparcos: [1],
};
/** The scene's units in a light-year here, and the stars' matrix by it. */
const PER_LY = 2;
const MATRIX = [PER_LY, 0, 0, 0, 0, PER_LY, 0, 0, 0, 0, PER_LY, 0, 7, 8, 9, 1];

function setup(answer: () => Promise<GaiaStars | null> = () => Promise.resolve(STARS)) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 1, 1e9);
  const container = document.createElement('div');
  const hooks: (() => void)[] = [];
  const mark = { place: vi.fn(), stars: vi.fn(), drawn: vi.fn() };
  const want = vi.fn(answer);
  const requestRender = vi.fn();
  const layer = gaiaStars(
    { scene, camera, container, requestRender, afterRender: (hook) => hooks.push(hook) },
    mark,
    want,
  );
  const goTo = (lightYears: number) => {
    camera.position.set(0, 0, lightYears * PER_LY);
    for (const hook of hooks) hook();
  };
  const cloud = () => scene.getObjectByName('gaia-stars') as Points | undefined;
  const uniform = (name: string): unknown =>
    (cloud()?.material as ShaderMaterial | undefined)?.uniforms[name]?.value;
  return { layer, mark, want, goTo, cloud, uniform, container };
}

it('asks once the camera stays on the way out, then draws them and widens the mark', async () => {
  const { layer, mark, want, goTo, cloud, uniform } = setup();
  layer.place(MATRIX);
  goTo(100);
  await vi.advanceTimersByTimeAsync(5000);
  expect(want).not.toHaveBeenCalled();
  goTo(20_000);
  await vi.advanceTimersByTimeAsync(1100);
  goTo(21_000);
  await vi.advanceTimersByTimeAsync(5000);
  expect(want).toHaveBeenCalledTimes(1);
  expect(mark.drawn).toHaveBeenCalledWith(10_000);
  expect(cloud()?.visible).toBe(true);
  expect(cloud()?.matrix.elements).toEqual(MATRIX);
  expect(uniform('strength')).toBeGreaterThan(0);
  // The one the Hipparcos stars have too is marked, and drawn once those have gone.
  expect([...(cloud()?.geometry.getAttribute('twin').array ?? [])]).toEqual([0, 1]);
  expect(uniform('alone')).toBe(1);
  goTo(8000);
  expect(uniform('alone')).toBe(0);
  goTo(1000);
  expect(cloud()?.visible).toBe(false);
});

it('asks for nothing on a flight past the Galaxy, or where the stars are not shown', async () => {
  const { layer, want, goTo } = setup();
  goTo(20_000);
  await vi.advanceTimersByTimeAsync(5000);
  layer.place(MATRIX);
  goTo(20_000);
  await vi.advanceTimersByTimeAsync(500);
  goTo(1e6);
  await vi.advanceTimersByTimeAsync(5000);
  layer.place(null);
  goTo(20_000);
  await vi.advanceTimersByTimeAsync(5000);
  expect(want).not.toHaveBeenCalled();
});

it('leaves the mark as it was when the stars cannot be had, and asks no more', async () => {
  const { layer, mark, want, goTo, cloud } = setup(() => Promise.resolve(null));
  layer.place(MATRIX);
  await vi.advanceTimersByTimeAsync(0);
  goTo(20_000);
  await vi.advanceTimersByTimeAsync(2000);
  goTo(22_000);
  await vi.advanceTimersByTimeAsync(5000);
  expect(want).toHaveBeenCalledTimes(1);
  expect(mark.drawn).not.toHaveBeenCalled();
  expect(cloud()).toBeUndefined();
});

it('hides with the Galaxy, passes the Hipparcos stars on, and is stronger as what is known', async () => {
  const { layer, mark, goTo, cloud, uniform, container } = setup();
  layer.place(MATRIX);
  goTo(20_000);
  await vi.advanceTimersByTimeAsync(2000);
  const plain = Number(uniform('strength'));
  container.setAttribute('data-known', '');
  goTo(20_000);
  expect(Number(uniform('strength'))).toBeGreaterThanOrEqual(plain);
  const stars = { positions: [], deep: [] };
  layer.stars(stars);
  expect(mark.stars).toHaveBeenCalledWith(stars);
  layer.drawn(5);
  expect(mark.drawn).toHaveBeenLastCalledWith(5);
  layer.place(null);
  expect(mark.place).toHaveBeenLastCalledWith(null);
  expect(cloud()?.visible).toBe(false);
});
