// @vitest-environment happy-dom
import {
  PerspectiveCamera,
  type BufferAttribute,
  type LineSegments,
  type Mesh,
  type ShaderMaterial,
  type WebGLRenderer,
} from 'three';
import { describe, expect, it } from 'vitest';

import { testHost } from '../testHost';
import { outlineLayer } from './outlineLayer';
import { testSquare } from './testLand';

function drawn() {
  const globe = testHost();
  const layer = outlineLayer(globe.host);
  const group = globe.earth.getObjectByName('mine-outlines');
  if (group === undefined) throw new Error('not on Earth');
  const parts = (): (Mesh | LineSegments)[] => group.children as (Mesh | LineSegments)[];
  const full = (part = 0): number[] => [
    ...(parts()[part]?.geometry.getAttribute('full') as BufferAttribute).array,
  ];
  return { globe, layer, group, parts, full };
}

describe('the largest mines’ outlines on the ground (#2078)', () => {
  it('lays each square out once, and gives its corners a new number at each step', () => {
    const { globe, layer, group, parts, full } = drawn();
    expect(group.visible).toBe(false);
    const square = testSquare();
    layer.update({ squares: [square], over: 1 });
    expect(group.visible).toBe(true);
    expect(parts()).toHaveLength(2);
    const [filled] = parts();
    expect(full()).toEqual([...Array<number>(8).fill(0.25), 0, 0, 0]);
    const attribute = filled?.geometry.getAttribute('full') as BufferAttribute;
    const { version } = attribute;
    layer.update({ squares: [square], over: 1 });
    expect(attribute.version).toBe(version);
    layer.update({ squares: [square], over: 8 });
    expect(attribute.version).toBeGreaterThan(version);
    // Green again, and as full (#2268).
    expect(full()[0]).toBeCloseTo(2.75);
    expect(full()[8]).toBeCloseTo(-0.9);
    expect(parts()[0]).toBe(filled);
    expect(globe.requestRender).toHaveBeenCalledTimes(3);
  });

  it('shows only the squares in view, and none from afar', () => {
    const { globe, layer, group, parts } = drawn();
    const [here, there] = [testSquare(), testSquare('n40e100')];
    layer.update({ squares: [here, there], over: 8 });
    layer.update({ squares: [there], over: 8 });
    expect(parts().map(({ visible }) => visible)).toEqual([false, false, true, true]);
    layer.update(null);
    expect(group.visible).toBe(false);
    layer.dispose?.();
    expect(globe.earth.children).toHaveLength(0);
  });

  it('comes in as the camera nears, over the detailed ground', () => {
    const { globe, layer, parts } = drawn();
    layer.update({ squares: [testSquare()], over: 8 });
    const [filled] = parts();
    if (filled === undefined) throw new Error('nothing drawn');
    const material = filled.material as ShaderMaterial;
    const at = (distance: number): unknown => {
      const camera = new PerspectiveCamera();
      camera.position.set(0, 0, distance);
      filled.onBeforeRender(
        null as unknown as WebGLRenderer,
        globe.scene,
        camera,
        filled.geometry,
        material,
        globe.earth,
      );
      return material.uniforms['near']?.value;
    };
    expect(at(2)).toBe(0);
    expect(at(1.05)).toBe(1);
    expect(filled.renderOrder).toBeGreaterThan(0);
    // What is over the horizon is told by the shader, not by the depth of the ground.
    expect(material.depthTest).toBe(false);
  });
});
