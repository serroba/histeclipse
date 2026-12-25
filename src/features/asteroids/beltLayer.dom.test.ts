// @vitest-environment happy-dom
import { Points, Scene } from 'three';
import { expect, it, vi } from 'vitest';
import type { LayerHost, Triple } from '../../globe/layerHost';
import { asteroidBelt, type SceneAsteroid } from './beltLayer';

it('fades each dot and its button together, leaving no targets after zooming away', () => {
  const scene = new Scene();
  const container = document.createElement('div');
  const layer = asteroidBelt({
    scene,
    container,
    spaceToScene: () => (km: Triple) => km,
    afterRender: vi.fn(),
    pickable: vi.fn(),
    requestRender: vi.fn(),
  } as unknown as LayerHost);
  const vesta: SceneAsteroid = {
    number: '4',
    name: 'Vesta',
    diameterKm: 523,
    km: [1, 2, 3],
    named: true,
    opacity: 0.25,
  };
  layer.update([vesta, { ...vesta, named: false, opacity: 0.75 }]);
  const group = scene.children[0];
  const dots = group?.children
    .filter((child): child is Points => child instanceof Points)
    .find((child) => child.geometry.drawRange.count > 0);
  if (dots === undefined) throw new Error('missing asteroid dots');
  expect(dots.geometry.drawRange.count).toBe(2);
  expect(dots.material).toMatchObject({ transparent: true, vertexColors: true });
  const colours = dots.geometry.getAttribute('color');
  expect(colours.getW(0)).toBe(0.25);
  expect(colours.getW(1)).toBe(0.75);
  const button = container.querySelector('button');
  expect(button?.dataset['pick']).toBe('asteroid:4');
  expect(button?.style.opacity).toBe('0.25');
  layer.update([{ ...vesta, opacity: 1 }]);
  expect(colours.getW(0)).toBe(1);
  expect(button?.style.opacity).toBe('1');
  layer.update(null);
  expect(group?.visible).toBe(false);
  expect(button?.hidden).toBe(true);
  expect(container.dataset['asteroids']).toBeUndefined();
});
