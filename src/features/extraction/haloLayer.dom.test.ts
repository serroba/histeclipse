// @vitest-environment happy-dom
import type { Group, Mesh } from 'three';
import { describe, expect, it } from 'vitest';

import { haloLayer } from './haloLayer';
import { testExtraction, testPaths } from './testExtraction';
import { testHost } from './testHost';

const extraction = testExtraction();
const paths = testPaths();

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
    layer.update({ extraction, year: 1752, paths: [] });
    globe.frame();
    expect(halo(globe)?.visible).toBe(true);
    expect(corners(halo(globe))).toBe(2 * 4 * 6);
    expect(halo(globe)?.quaternion.equals(globe.camera.quaternion)).toBe(true);
    const names = [...globe.container.querySelectorAll('span')].map((name) => name.textContent);
    expect(names[0]).toBe('1752: 0.0 Gt of CO₂ a year\n40% of all emitted to 1754');
    layer.update({ extraction, year: 1754, paths: [] });
    expect(corners(halo(globe))).toBe(4 * 4 * 6);
    // The same year again draws nothing new.
    const spans = [...globe.container.querySelectorAll('span')];
    layer.update({ extraction, year: 1754, paths: [] });
    expect([...globe.container.querySelectorAll('span')]).toEqual(spans);
  });

  it('draws again when the reader turns, and fits a tall screen with its flare at the bottom', () => {
    const globe = testHost(375, 812);
    const layer = haloLayer(globe.host);
    layer.update({ extraction, year: 1754, paths: [] });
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

  it('carries on along the paths ahead as dashes under the measured years, named in their colours', () => {
    const globe = testHost();
    const layer = haloLayer(globe.host);
    layer.update({ extraction, year: 1754, paths: [] });
    const dashes = () =>
      (
        halo(globe)?.getObjectByName('extraction-halo-paths') as Mesh | undefined
      )?.geometry.getAttribute('position');
    expect(dashes()?.count).toBe(0);
    layer.update({ extraction, year: 1754, paths });
    globe.frame();
    // Two paths, three dashes each, two triangles a dash.
    expect(dashes()?.count).toBe(2 * 3 * 6);
    expect(halo(globe)?.getObjectByName('extraction-halo-paths')?.renderOrder).toBe(-1);
    const named = [...globe.container.querySelectorAll<HTMLElement>('.is-path')];
    expect(named.map((name) => name.textContent)).toEqual(['Very high', 'Very low']);
    expect(named.map((name) => name.style.color)).toEqual(['rgb(255 97 140)', 'rgb(110 232 199)']);
    // Another year moves the bands, not the paths: their corners are kept as they are.
    const kept = dashes();
    layer.update({ extraction, year: 1752, paths });
    expect(dashes()).toBe(kept);
    expect(corners(halo(globe))).toBe(2 * 4 * 6);
    // Off and on again, they are drawn again.
    layer.update(null);
    layer.update({ extraction, year: 1752, paths });
    expect(dashes()).not.toBe(kept);
    expect(dashes()?.count).toBe(2 * 3 * 6);
  });

  it('hides when off, draws nothing more until on again, and lets go of its parts', () => {
    const globe = testHost();
    const layer = haloLayer(globe.host);
    layer.update({ extraction, year: 1754, paths: [] });
    layer.update(null);
    globe.frame();
    expect(halo(globe)?.visible).toBe(false);
    expect(globe.container.querySelectorAll('span')).toHaveLength(0);
    layer.dispose?.();
    expect(halo(globe)).toBeUndefined();
  });
});
