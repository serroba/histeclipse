// @vitest-environment happy-dom
import {
  AdditiveBlending,
  NormalBlending,
  PerspectiveCamera,
  type BufferAttribute,
  type Points,
  type ShaderMaterial,
  type WebGLRenderer,
} from 'three';
import { describe, expect, it } from 'vitest';

import { testHost } from '../testHost';
import { placesLayer, type Lit } from './placesLayer';

const at: Lit['at'] = [
  [0, 0],
  [90, 0],
];
const tint = [1, 0.5, 0] as const;
const lit = (...light: number[]): Lit => ({
  at,
  light: new Float32Array(light),
  tint,
  heart: tint,
  adds: true,
});

describe('places lit on the ground (#2077)', () => {
  it('puts each just off the ground where it is, and changes only its light with the year', () => {
    const globe = testHost();
    const layer = placesLayer(globe.host);
    const points = globe.earth.getObjectByName('extraction-places') as Points;
    expect(points.visible).toBe(false);
    layer.update(lit(1, 0));
    expect(points.visible).toBe(true);
    const placed = points.geometry.getAttribute('position');
    expect(placed.count).toBe(2);
    expect(placed.getX(0)).toBeCloseTo(1.0015, 4);
    expect(placed.getY(1)).toBeCloseTo(1.0015, 4);
    layer.update(lit(0, 0.5));
    expect(points.geometry.getAttribute('position')).toBe(placed);
    const light = points.geometry.getAttribute('light') as BufferAttribute;
    expect([...light.array]).toEqual([0, 0.5]);
    // The same light again is not sent to the graphics card again.
    layer.update({ ...lit(0, 0), light: light.array as Float32Array<ArrayBuffer> });
    expect(points.geometry.getAttribute('light')).toBe(light);
    layer.update(null);
    expect(points.visible).toBe(false);
    expect(globe.requestRender).toHaveBeenCalledTimes(4);
    layer.dispose?.();
    expect(globe.earth.children).toHaveLength(0);
  });

  it('adds the light of a fire to the ground, and lays a well’s over it', () => {
    const globe = testHost();
    const layer = placesLayer(globe.host);
    const points = globe.earth.getObjectByName('extraction-places') as Points;
    const material = points.material as ShaderMaterial;
    layer.update(lit(1, 0));
    expect(material.blending).toBe(AdditiveBlending);
    layer.update({ ...lit(1, 0), adds: false });
    expect(material.blending).toBe(NormalBlending);
    // After the detailed ground laid down close up.
    expect(points.renderOrder).toBeGreaterThan(0);
  });

  it('sizes the points for the picture it is drawn in, and dims them from where it is told', () => {
    const globe = testHost();
    const layer = placesLayer(globe.host);
    layer.update(lit(1, 1));
    const points = globe.earth.getObjectByName('extraction-places') as Points;
    const camera = new PerspectiveCamera(90, 1);
    const renderer = { domElement: { height: 1600 }, getPixelRatio: () => 2 };
    camera.position.set(0, 0, 1.1);
    const drawn = (): void => {
      points.onBeforeRender(
        renderer as unknown as WebGLRenderer,
        globe.scene,
        camera,
        points.geometry,
        points.material as ShaderMaterial,
        globe.earth,
      );
    };
    drawn();
    const { uniforms } = points.material as ShaderMaterial;
    expect(uniforms['scale']?.value).toBeCloseTo(800);
    expect(uniforms['ratio']?.value).toBe(2);
    // As bright from any distance, unless told otherwise.
    expect(uniforms['all']?.value).toBe(1);
    layer.update({ ...lit(1, 1), from: (distance) => distance / 2 });
    drawn();
    expect(uniforms['all']?.value).toBeCloseTo(0.55);
  });
});
