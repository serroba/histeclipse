// @vitest-environment happy-dom
import { PerspectiveCamera, Scene, Vector3 } from 'three';
import { expect, it, vi } from 'vitest';
import { focusOf } from '../../globe/focus';
import type { LayerHost } from '../../globe/layerHost';
import { MOON_RADIUS_EARTH_RADII as R } from '../../globe/spaceFrame';
import { arrivalDistance, DIRECT, ECHO, LOCAL, MOON, secondsAt } from '../../state/flareClock';
import { FLARE_APPROACH } from '../../state/slices/sheets';
import { parseViewState } from '../../state/url';
import { flareArrival, passage } from './flareArrival';

const moon = new Vector3(60, 21, 0);
const travel = new Vector3(1, 0, 0);

it('meets the atmosphere, touches the near lunar surface and returns to the receiver', () => {
  const here = passage(moon, travel, DIRECT);
  expect(here.target.length()).toBe(0);
  expect(here.depth).toBeLessThan(-1);
  expect(here.receiver.dot(travel)).toBeCloseTo(here.depth);
  const there = passage(moon, travel, MOON);
  expect(there.target).toEqual(moon);
  expect(there.hit.distanceTo(moon)).toBeCloseTo(R);
  expect(there.hit.dot(travel)).toBeCloseTo(there.depth);
  expect(there.returnPoint).toEqual(there.hit);
  const end = passage(moon, travel, ECHO);
  expect(end.returnPoint.distanceTo(here.receiver)).toBeCloseTo(0);
  expect(end.target.length()).toBeLessThan(1);
  expect(secondsAt(ECHO)).toBeCloseTo(2.8);
});

it('keeps both legs continuous and fits old shared links to the moving front', () => {
  for (let t = LOCAL + 1; t <= ECHO; t++) {
    expect(secondsAt(t)).toBeGreaterThan(secondsAt(t - 1));
    expect(Math.abs(arrivalDistance(t) - arrivalDistance(t - 1))).toBeLessThan(6);
  }
  const read = (t: number) => parseViewState('?flare=' + String(t), new Date('2026-01-01')).state;
  expect(focusOf(read(FLARE_APPROACH - 1))).toBe('galactic:flare');
  for (const tick of [FLARE_APPROACH, DIRECT, 790, MOON, 930, ECHO]) {
    const state = read(tick);
    expect(focusOf(state)).toBe('galactic:arrival');
    expect(state.camera.distance).toBeCloseTo(arrivalDistance(tick));
  }
  expect(arrivalDistance(790)).toBeGreaterThan(moon.length());
  expect(arrivalDistance(MOON)).toBeLessThan(arrivalDistance(DIRECT));
});

it('waits for the native Moon on reload, follows it, and rewinds both light effects', () => {
  const scene = new Scene();
  const container = document.createElement('div');
  const camera = new PerspectiveCamera(45, 1, 0.001, 1e18);
  camera.position.z = 120;
  camera.updateMatrixWorld();
  const holdPoint = vi.fn();
  const frame = { shown: false, position: moon.clone() };
  const view = flareArrival({
    camera,
    scene,
    container,
    holdPoint,
    requestRender: vi.fn(),
    spaceToScene: () => () => [-1, 0, 0],
    bodyFrame: () => frame,
  } as unknown as LayerHost<'holdPoint'>);
  const part = (id: string) => scene.getObjectByName(id);
  view.draw(MOON);
  expect(holdPoint).not.toHaveBeenCalled();
  frame.shown = true;
  view.draw(MOON);
  expect(holdPoint).toHaveBeenLastCalledWith('galactic:arrival', moon);
  expect(part('incoming-front')?.position.x).toBeCloseTo(moon.x - R);
  expect(part('lunar-surface')?.position).toEqual(moon);
  expect(part('ionosphere')?.visible).toBe(true);
  view.draw(ECHO);
  expect(container.textContent).toContain('Lunar echo');
  const shell = part('lunar-echo');
  const detector = part('INTEGRAL');
  if (!shell || !detector) throw new Error('Missing echo');
  expect(shell.visible).toBe(true);
  expect(shell.scale.x).toBeCloseTo(shell.position.distanceTo(detector.position));
  view.draw(LOCAL);
  expect(shell.visible).toBe(false);
  expect(part('ionosphere')?.visible).toBe(false);
  expect(part('lunar-surface')?.visible).toBe(false);
  expect(container.textContent).toContain('Gamma rays');
  view.dispose();
  expect(scene.children).toHaveLength(0);
  expect(container.children).toHaveLength(0);
  expect(holdPoint).toHaveBeenLastCalledWith('galactic:arrival', null);
});
