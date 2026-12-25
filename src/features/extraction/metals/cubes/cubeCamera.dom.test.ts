// @vitest-environment happy-dom
import { Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { between, cubeCamera } from './cubeCamera';
import type { Plot } from './cubeModel';

const room = { width: 1000, height: 800, top: 0, bottom: 0, left: 0, panels: [] };
const small: Plot = { id: 'gold', full: 20, x: 12, rings: [] };
const large: Plot = { id: 'steel', full: 2000, x: 4000, rings: [] };

function made(still = false) {
  const canvas = document.createElement('canvas');
  const ask = vi.fn<() => void>();
  const stand = cubeCamera(canvas, still, ask);
  stand.fit(room);
  const away = () => stand.camera.position.distanceTo(stand.target);
  const press = (key: string, over: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, cancelable: true, ...over });
    canvas.dispatchEvent(event);
    return event.defaultPrevented;
  };
  return { canvas, ask, stand, away, press };
}

describe('the camera among the cubes (#2075)', () => {
  it('steps down from above the first time, and is there when the way down ends', () => {
    const { stand, away, ask } = made();
    stand.visit(small, room);
    expect(ask).toHaveBeenCalled();
    expect(stand.step(100)).toBe(true);
    const [far, high] = [away(), stand.camera.position.y];
    expect(stand.step(900)).toBe(true);
    expect(away()).toBeLessThan(far);
    expect(stand.step(1700)).toBe(false);
    expect(far / away()).toBeCloseTo(7);
    expect(high).toBeGreaterThan(stand.camera.position.y * 3);
    // Before the cube's middle, and above the ground.
    expect(stand.target.toArray()).toEqual([22, 10, -6]);
    expect(stand.camera.position.y).toBeGreaterThan(0);
  });

  it('goes across to the next, the larger one from as many of its sides away', () => {
    const { stand, away } = made();
    stand.visit(small, room);
    stand.step(0);
    stand.step(5000);
    const sides = away() / small.full;
    stand.visit(large, room);
    expect(stand.step(6000)).toBe(true);
    expect(stand.target.x).toBeCloseTo(22);
    expect(stand.step(7100)).toBe(false);
    expect(away() / large.full).toBeCloseTo(sides);
    expect(stand.target.x).toBeCloseTo(5000);
  });

  it('is there at once for a reader who asked for less motion', () => {
    const { stand } = made(true);
    stand.visit(small, room);
    expect(stand.step(0)).toBe(false);
    expect(stand.target.x).toBeCloseTo(22);
  });

  it('stands back as the panels take more room, on the way there and after', () => {
    const { stand, away } = made();
    const less = { ...room, bottom: 400 };
    stand.visit(small, room);
    stand.step(0);
    stand.fit(less);
    stand.step(5000);
    const back = away();
    stand.fit(room);
    expect(away()).toBeLessThan(back);
    stand.fit(less);
    expect(away()).toBeCloseTo(back);
  });

  it('is the reader’s once they turn or zoom, and never goes into the cube', () => {
    const { stand, away, press } = made();
    stand.visit(small, room);
    stand.step(0);
    stand.step(800);
    expect(press('ArrowLeft')).toBe(true);
    // Stopped where it was, turned; the panels no longer move it.
    expect(stand.step(900)).toBe(false);
    const at = stand.camera.position.clone();
    stand.fit({ ...room, bottom: 400 });
    expect(stand.camera.position.distanceTo(at)).toBeCloseTo(0);
    for (const key of ['ArrowRight', 'ArrowUp', 'ArrowDown', '-']) expect(press(key)).toBe(true);
    for (let i = 0; i < 60; i += 1) press(i % 2 === 0 ? '+' : '=');
    expect(away()).toBeCloseTo(small.full * 1.05);
    for (let i = 0; i < 60; i += 1) press('ArrowDown');
    expect(stand.camera.position.y).toBeGreaterThan(0);
    // Its keys are its own: the rest, and the browser's, go on to the page.
    expect(press('a')).toBe(false);
    expect(press('-', { ctrlKey: true })).toBe(false);
    // Another cube is gone to all the same.
    stand.visit(large, room);
    stand.step(1000);
    stand.step(9000);
    expect(stand.target.x).toBeCloseTo(5000);
    stand.dispose();
  });

  it('stands back for the tower beside a cube smaller than it', () => {
    const { stand, away } = made(true);
    const nickel: Plot = { id: 'nickel', full: 220, x: 500, rings: [] };
    stand.visit(nickel, room);
    stand.step(0);
    const [back, middle] = [away(), stand.target.y];
    stand.visit({ ...nickel, full: 297 }, room);
    stand.step(1);
    expect([away(), stand.target.y]).toEqual([expect.closeTo(back, 3), expect.closeTo(middle, 3)]);
  });

  it('waits for a cube to go to: a key pressed before then moves nothing out of reach', () => {
    const { stand, press } = made(true);
    expect(press('+')).toBe(true);
    stand.visit(small, room);
    stand.step(0);
    expect(stand.target.x).toBeCloseTo(22);
  });

  it('goes in by the same share of the way each moment', () => {
    const from = { target: new Vector3(), offset: new Vector3(0, 0, 1) };
    const to = { target: new Vector3(99, 0, 0), offset: new Vector3(0, 0, 100) };
    const half = between(from, to, 0.5);
    expect(half.offset.length()).toBeCloseTo(10);
    expect(half.target.x).toBeCloseTo(9);
    const level = between(from, { ...from, target: new Vector3(4, 0, 0) }, 0.5);
    expect(level.target.x).toBeCloseTo(2);
  });
});
