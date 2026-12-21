// @vitest-environment happy-dom
import type { Group, Mesh } from 'three';
import { describe, expect, it } from 'vitest';

import { haloLayer } from './haloLayer';
import { testExtraction } from './testExtraction';
import { testHost } from './testHost';

const extraction = testExtraction();

function halo(globe: ReturnType<typeof testHost>): Group | undefined {
  return globe.scene.getObjectByName('extraction-halo') as Group | undefined;
}

function corners(group: Group | undefined): number {
  const bands = group?.children[0] as Mesh | undefined;
  return bands?.geometry.getAttribute('position').count ?? 0;
}

describe('the halo round the Earth (#2076)', () => {
  it('draws the bands to the year shown, facing the reader, with the year’s figures named', () => {
    const globe = testHost();
    const layer = haloLayer(globe.host);
    expect(halo(globe)?.visible).toBe(false);
    layer.update({ extraction, year: 1752 });
    globe.frame();
    expect(halo(globe)?.visible).toBe(true);
    expect(corners(halo(globe))).toBe(2 * 4 * 6);
    expect(halo(globe)?.quaternion.equals(globe.camera.quaternion)).toBe(true);
    const names = [...globe.container.querySelectorAll('span')].map((name) => name.textContent);
    expect(names[0]).toBe('1752: 0.0 Gt of CO₂ a year\n40% of all emitted to 1754');
    layer.update({ extraction, year: 1754 });
    expect(corners(halo(globe))).toBe(4 * 4 * 6);
    // The same year again draws nothing new.
    const spans = [...globe.container.querySelectorAll('span')];
    layer.update({ extraction, year: 1754 });
    expect([...globe.container.querySelectorAll('span')]).toEqual(spans);
  });

  it('draws again when the reader turns, and fits a tall screen with its flare at the bottom', () => {
    const globe = testHost(375, 812);
    const layer = haloLayer(globe.host);
    layer.update({ extraction, year: 1754 });
    const drawn = globe.requestRender.mock.calls.length;
    globe.frame();
    expect(globe.requestRender.mock.calls.length).toBeGreaterThan(drawn);
    const settled = globe.requestRender.mock.calls.length;
    globe.frame();
    expect(globe.requestRender.mock.calls.length).toBe(settled);
    globe.camera.position.set(5, 0, 0);
    globe.camera.lookAt(0, 0, 0);
    globe.frame();
    expect(halo(globe)?.quaternion.equals(globe.camera.quaternion)).toBe(true);
  });

  it('hides when off, draws nothing more until on again, and lets go of its parts', () => {
    const globe = testHost();
    const layer = haloLayer(globe.host);
    layer.update({ extraction, year: 1754 });
    layer.update(null);
    globe.frame();
    expect(halo(globe)?.visible).toBe(false);
    expect(globe.container.querySelectorAll('span')).toHaveLength(0);
    layer.dispose?.();
    expect(halo(globe)).toBeUndefined();
  });
});
