// @vitest-environment happy-dom
import {
  type Color,
  Matrix4,
  Texture,
  TextureLoader,
  type Mesh,
  FrontSide,
  type ShaderMaterial,
  Vector3,
} from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { TODAY } from '../../astro/expansion';
import { COSMIC_START } from '../../deepTime/cosmicTime';
import type { LayerHost } from '../../globe/layerHost';
import { CMB_TEXTURE, LAST_SCATTERING_MLY, cmbOpacity, cmbSphere } from './cmbSphere';

function setup() {
  let loaded: (() => void) | undefined;
  const load = vi.spyOn(TextureLoader.prototype, 'load').mockImplementation((_url, onLoad) => {
    loaded = () => {
      onLoad?.(new Texture());
    };
    return new Texture();
  });
  const drawOver = vi.fn<LayerHost['drawOver']>();
  const requestRender = vi.fn();
  const sphere = cmbSphere({ drawOver, requestRender }, '/base/');
  const view = (stretch: number) => ({
    width: 1000,
    height: 600,
    matrix: new Matrix4().makeScale(2, 3, 4),
    eye: new Vector3(),
    stretch,
    closer: 1,
    horizonMly: 46_186,
    project: () => null,
  });
  const material = () => {
    const scene = drawOver.mock.lastCall?.[0];
    return (scene?.children[0] as Mesh<never, ShaderMaterial> | undefined)?.material;
  };
  return { load, drawOver, requestRender, sphere, view, material, loaded: () => loaded?.() };
}

afterEach(() => {
  vi.restoreAllMocks();
});

it('fetches its map the first time it is drawn, once, and draws once it has come', () => {
  const { load, drawOver, requestRender, sphere, view, loaded } = setup();
  sphere.draw(view(1), LAST_SCATTERING_MLY * 3, COSMIC_START);
  sphere.draw(view(1), LAST_SCATTERING_MLY * 3, COSMIC_START);
  expect(load).toHaveBeenCalledOnce();
  expect(load.mock.lastCall?.[0]).toBe(`/base/${CMB_TEXTURE}`);
  expect(drawOver).not.toHaveBeenCalled();
  loaded();
  expect(requestRender).toHaveBeenCalledOnce();
  sphere.draw(view(1), LAST_SCATTERING_MLY * 3, COSMIC_START);
  expect(drawOver).toHaveBeenCalledOnce();
  expect(drawOver.mock.lastCall?.[1].projectionMatrix.equals(view(1).matrix)).toBe(true);
  sphere.dispose();
});

it('glows orange as the light is set free, is in made-up colours in the dark ages, and is gone today', () => {
  const { sphere, view, drawOver, material, loaded } = setup();
  sphere.draw(view(1), 1, COSMIC_START);
  loaded();
  sphere.draw(view(0.25), 22_000, COSMIC_START);
  const early = material()?.uniforms;
  expect(early?.['glow']?.value).toBeCloseTo(1, 2);
  expect(early?.['opacity']?.value).toBe(1);
  const tint = early?.['tint']?.value as Color;
  expect(tint.r).toBe(1);
  expect(tint.b).toBeLessThan(tint.g);
  const darkAges = 0.04;
  sphere.draw(view(1), LAST_SCATTERING_MLY * 3, darkAges);
  expect(material()?.uniforms['glow']?.value).toBe(0);
  expect(material()?.uniforms['opacity']?.value).toBeCloseTo(cmbOpacity(darkAges));
  expect(cmbOpacity(darkAges)).toBeGreaterThan(0);
  const drawn = drawOver.mock.calls.length;
  sphere.draw(view(1), LAST_SCATTERING_MLY * 3, TODAY);
  expect(cmbOpacity(TODAY)).toBe(0);
  expect(drawOver).toHaveBeenCalledTimes(drawn);
});

it('is drawn only from outside, fading as the camera comes near it', () => {
  const { sphere, view, drawOver, material, loaded } = setup();
  sphere.draw(view(1), 1, COSMIC_START);
  loaded();
  sphere.draw(view(1), LAST_SCATTERING_MLY / 2, COSMIC_START);
  expect(drawOver).not.toHaveBeenCalled();
  sphere.draw(view(1), LAST_SCATTERING_MLY * 1.25, COSMIC_START);
  expect(material()?.uniforms['opacity']?.value).toBeCloseTo(0.5);
  expect(material()?.side).toBe(FrontSide);
  sphere.draw(view(0.25), LAST_SCATTERING_MLY / 2, COSMIC_START);
  expect(material()?.uniforms['opacity']?.value).toBe(1);
});
