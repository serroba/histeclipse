// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import type { PerspectiveCamera, WebGLRenderer } from 'three';
import { J2000_TO_GALACTIC } from '../../astro/galactic';
import { LY_PER_KPC, R0_KPC } from '../../astro/milkyWay';
import { type FigureDepths } from '../../data/figureDepths';
import type { NearbyStars, StarPoints } from '../../data/nearbyStars';
import { estimatedStars, visitField, destinationFor } from '../../data/starVisits';
import sky from '../../../public/data/sky.json';
import depths from '../../../public/data/figure-depths.json';
import nearby from '../../../public/data/nearby-stars.json';
import { destinationSky } from './destinationSky';
import { lookAround } from './lookAround';
import { systems } from './catalogue';

it('appends only the checked estimates and preserves nearby row numbers', () => {
  const original = nearby as unknown as NearbyStars;
  const source = depths as unknown as FigureDepths;
  const { field, names } = visitField(original, [], source);
  expect(names).toHaveLength(3);
  for (const { index, hip } of names) {
    const measure = source.stars.find((s) => s[0] === hip);
    if (measure === undefined || measure[1] === null || measure[5] === null || measure[6] === null)
      throw new Error('Missing star');
    expect(index).toBeGreaterThanOrEqual(original.stars.length);
    expect(measure[5] / measure[6]).toBeLessThan(5);
    expect(estimatedStars.get(hip)?.bv).toBe(sky.stars.bv[sky.stars.hr.indexOf(measure[1])]);
    expect(field.stars[index]?.slice(0, 4)).toEqual([
      measure[2],
      measure[3],
      measure[5],
      measure[4],
    ]);
  }
  expect(visitField(original, names, source).field.stars).toHaveLength(original.stars.length);
  expect(visitField(original, [], null).field).toBe(original);
  expect(visitField(original, [], { ...source, stars: [] }).names).toHaveLength(0);
  expect(destinationFor(27989)).toBe('27989~star');
  expect(destinationFor(37826)).toBe('37826');
});

const points: StarPoints = {
  count: 4,
  positions: new Float32Array([10, 0, 0, 10, 32.61563777, 0, 0, 0, 11, 1, 1, 1]),
  colours: new Float32Array(12).fill(1),
  absolute: new Float32Array([3, 4, 1, 38]),
};
const names = new Map([
  [0, 'Origin'],
  [1, 'Near'],
  [2, 'Other'],
  [3, 'Faint'],
]);

it('moves the observer, recomputes local magnitudes, and puts the Sun opposite the outbound bearing', () => {
  const sky = destinationSky(points, 0, names);
  const near = sky.beacons.find((b) => b.name === 'Near');
  expect(near?.magnitude).toBeCloseTo(4);
  expect(near?.direction.length()).toBeCloseTo(32.61563777);
  expect(sky.beacons.map((b) => b.name)).toEqual(['Our Sun', 'Galactic centre', 'Other', 'Near']);
  expect(sky.sun.length()).toBeCloseTo(10);
  expect(sky.sun.x).toBeCloseTo(-10 * J2000_TO_GALACTIC[0][0]);
  expect(sky.core.x - sky.sun.x).toBeCloseTo(R0_KPC * LY_PER_KPC);
  sky.dispose();
});

it('rotates and zooms from the host, aims at a label, and returns to its system', () => {
  const field = document.createElement('div');

  const render = vi.fn((_scene: unknown, eye: PerspectiveCamera) => eye.fov);
  const system = systems[0];
  if (!system) throw new Error('No system');
  const choose = vi.fn();
  const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800);
  const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
  const top = vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.tagName === 'FOOTER' ? 530 : 0;
  });
  try {
    const close = lookAround(field, { render } as unknown as WebGLRenderer, points, {
      system: { ...system, index: 0 },
      names,
      choose,
    });
    const area = field.querySelector<HTMLElement>('.outlook-window');
    if (!area) throw new Error('Missing sky');
    area.setPointerCapture = vi.fn();
    const event = (type: string, id: number, x: number) => {
      area.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: 100 }));
    };
    event('pointermove', 2, 45);
    event('pointerdown', 1, 100);
    event('pointermove', 1, 120);
    event('pointerdown', 2, 160);
    event('pointermove', 2, 200);
    expect(render.mock.results.at(-1)?.value).toBe(39);
    event('lostpointercapture', 1, 100);
    area.dispatchEvent(new WheelEvent('wheel', { deltaY: 12 }));
    area.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    area.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    field.querySelector<HTMLButtonElement>('.outlook-controls button')?.click();
    expect(field.querySelector('.outlook-status')?.textContent).toContain('Our Sun');
    field.querySelector<HTMLButtonElement>('.outlook-labels button')?.click();
    field.querySelector<HTMLButtonElement>('.outlook-controls button:last-child')?.click();
    expect(field.querySelector('.is-target')?.textContent).toContain('Galactic centre');
    field.querySelector<HTMLButtonElement>('.outlook-links button')?.click();
    expect(choose).toHaveBeenCalledWith(String(system.hip));
    close();
    expect(field.childElementCount).toBe(0);
  } finally {
    width.mockRestore();
    height.mockRestore();
    top.mockRestore();
  }
});
