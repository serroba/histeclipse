// @vitest-environment happy-dom
import { DataTexture, type Mesh, Matrix4, type ShaderMaterial, Texture, Vector3 } from 'three';
import { expect, it, vi } from 'vitest';
import type { Projection } from '../../globe/galaxyProjection';
import type { LayerHost } from '../../globe/layerHost';
import { picturePass, type Shown } from './picturePass';
import { placePicture } from './pictureInSpace';

/** A picture 300″ square, 1000 million light-years out along x. */
const shown = (id: string): Shown => ({
  id,
  url: `/pictures/famous/${id}.webp`,
  placed: placePicture({ ra: 0, dec: 0, width: 300, height: 300, up: 0 }, 1000),
});

function setup() {
  const drawOver = vi.fn<LayerHost['drawOver']>();
  const requestRender = vi.fn();
  const container = document.createElement('div');
  const loads: { url: string; loaded: (texture: Texture) => void; texture: Texture }[] = [];
  const pass = picturePass(
    { drawOver, requestRender, container, maxAnisotropy: 8 },
    (url, loaded) => {
      const texture = new Texture();
      loads.push({ url, loaded, texture });
      return texture;
    },
  );
  /** A view `pixels` per million light-years at the picture, from `eye`. */
  const view = (pixels: number, eye = new Vector3(999, 0, 0)): Projection => ({
    width: 1000,
    height: 600,
    matrix: new Matrix4().makeScale(2, 3, 4),
    eye,
    stretch: 1,
    closer: 1,
    horizonMly: 46_186,
    project: () => ({ x: 500, y: 300, scale: pixels }),
  });
  const sheet = () => drawOver.mock.lastCall?.[0].children[0] as Mesh | undefined;
  const material = () => sheet()?.material as ShaderMaterial | undefined;
  return { pass, drawOver, requestRender, container, loads, view, sheet, material };
}

// Its side is about 1.45 million light-years: 100 pixels a million is some 145 across.
const LARGE = 100;

it('draws nothing, and says so, with no picture to show', () => {
  const { pass, drawOver, container } = setup();
  container.dataset['pictureInSpace'] = 'old';
  expect(pass.draw(setup().view(LARGE), null)).toBe(0);
  expect(drawOver).not.toHaveBeenCalled();
  expect(container.dataset['pictureInSpace']).toBeUndefined();
});

it('fetches the picture once, and draws it only once it has come', () => {
  const { pass, drawOver, requestRender, loads, view, container } = setup();
  expect(pass.draw(view(LARGE), shown('cartwheel'))).toBe(0);
  pass.draw(view(LARGE), shown('cartwheel'));
  expect(loads.map(({ url }) => url)).toEqual(['/pictures/famous/cartwheel.webp']);
  expect(loads[0]?.texture.anisotropy).toBe(8);
  expect(drawOver).not.toHaveBeenCalled();
  const first = loads[0];
  first?.loaded(first.texture);
  expect(requestRender).toHaveBeenCalledOnce();
  expect(pass.draw(view(LARGE), shown('cartwheel'))).toBe(1);
  expect(drawOver).toHaveBeenCalledOnce();
  expect(container.dataset['pictureInSpace']).toBe('cartwheel');
});

it('places the sheet at its corners, through the view’s own matrix, as bright as it shows', () => {
  const { pass, loads, view, sheet, material, drawOver } = setup();
  pass.draw(view(LARGE), shown('cartwheel'));
  loads[0]?.loaded(loads[0].texture);
  pass.draw(view(LARGE), shown('cartwheel'));
  const position = sheet()?.geometry.getAttribute('position');
  expect(position?.count).toBe(4);
  // Every corner 1000 million light-years out, give or take its half side.
  expect(position?.getX(0)).toBeCloseTo(1000, 0);
  expect(
    drawOver.mock.lastCall?.[1].projectionMatrix.equals(new Matrix4().makeScale(2, 3, 4)),
  ).toBe(true);
  expect(material()?.uniforms['opacity']?.value).toBe(1);
  expect(material()?.uniforms['picture']?.value).toBe(loads[0]?.texture);
});

it('gives way to its marker while small, and is not drawn from behind', () => {
  const { pass, loads, view, drawOver, container } = setup();
  pass.draw(view(LARGE), shown('cartwheel'));
  loads[0]?.loaded(loads[0].texture);
  expect(pass.draw(view(10), shown('cartwheel'))).toBe(0);
  expect(pass.draw(view(LARGE, new Vector3(1001, 0, 0)), shown('cartwheel'))).toBe(0);
  expect(drawOver).not.toHaveBeenCalled();
  expect(container.dataset['pictureInSpace']).toBeUndefined();
  const some = pass.draw(view(52), shown('cartwheel'));
  expect(some).toBeGreaterThan(0);
  expect(some).toBeLessThan(1);
});

it('swaps pictures, freeing the last, and ignores one that comes after it is replaced', () => {
  const { pass, loads, view, drawOver } = setup();
  pass.draw(view(LARGE), shown('cartwheel'));
  const old = loads[0];
  const dispose = vi.spyOn(old?.texture ?? new Texture(), 'dispose');
  pass.draw(view(LARGE), shown('hoags-object'));
  expect(dispose).toHaveBeenCalledOnce();
  old?.loaded(old.texture);
  expect(pass.draw(view(LARGE), shown('hoags-object'))).toBe(0);
  expect(drawOver).not.toHaveBeenCalled();
});

it('frees what it holds when disposed', () => {
  const { pass, loads, view, container } = setup();
  pass.draw(view(LARGE), shown('cartwheel'));
  loads[0]?.loaded(loads[0].texture);
  pass.draw(view(LARGE), shown('cartwheel'));
  const dispose = vi.spyOn(loads[0]?.texture ?? new Texture(), 'dispose');
  pass.dispose();
  expect(dispose).toHaveBeenCalledOnce();
  expect(container.dataset['pictureInSpace']).toBeUndefined();
});

it('draws a glow at once, needing no file, and frees the picture it replaces (#2037)', () => {
  const { pass, loads, view, material, container } = setup();
  pass.draw(view(LARGE), shown('m51'));
  const old = loads[0];
  const dispose = vi.spyOn(old?.texture ?? new Texture(), 'dispose');
  const glow: Shown = { id: 'm81', glow: '#98dfff', placed: shown('m81').placed };
  expect(pass.draw(view(LARGE), glow)).toBe(1);
  expect(dispose).toHaveBeenCalledOnce();
  expect(loads).toHaveLength(1);
  const texture = material()?.uniforms['picture']?.value as DataTexture | undefined;
  expect(texture).toBeInstanceOf(DataTexture);
  expect(texture?.image.width).toBe(64);
  expect(container.dataset['pictureInSpace']).toBe('m81');
});
