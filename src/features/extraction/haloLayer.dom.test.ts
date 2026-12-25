// @vitest-environment happy-dom
import type { Group, Mesh } from 'three';
import { describe, expect, it } from 'vitest';

import { pathColour } from '../../data/warmingTypes';
import { fuelCurve } from './curve';
import { haloLayer } from './haloLayer';
import { testExtraction, testPaths } from './testExtraction';
import { testHost } from './testHost';
/** Fossil CO₂ alone, and with the paths ahead. */
const record = fuelCurve(testExtraction(), []);
const whole = fuelCurve(testExtraction(), testPaths());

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
    layer.update({ curve: record, year: 1752, ahead: null });
    globe.frame();
    expect(halo(globe)?.visible).toBe(true);
    expect(corners(halo(globe))).toBe(2 * 4 * 6);
    expect(halo(globe)?.quaternion.equals(globe.camera.quaternion)).toBe(true);
    const names = [...globe.container.querySelectorAll('span')].map((name) => name.textContent);
    expect(names[0]).toBe('1752: 0.0 Gt of CO₂ a year\n40% of all emitted to 1754');
    layer.update({ curve: record, year: 1754, ahead: null });
    expect(corners(halo(globe))).toBe(4 * 4 * 6);
    // The same year again draws nothing new.
    const spans = [...globe.container.querySelectorAll('span')];
    layer.update({ curve: record, year: 1754, ahead: null });
    expect([...globe.container.querySelectorAll('span')]).toEqual(spans);
  });

  it('draws again when the reader turns, and fits a tall screen with its flare at the bottom', () => {
    const globe = testHost(375, 812);
    const layer = haloLayer(globe.host);
    layer.update({ curve: record, year: 1754, ahead: null });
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
    layer.update({ curve: record, year: 1754, ahead: null });
    const dashes = () =>
      (
        halo(globe)?.getObjectByName('extraction-halo-paths') as Mesh | undefined
      )?.geometry.getAttribute('position');
    expect(dashes()?.count).toBe(0);
    layer.update({ curve: whole, year: 1754, ahead: null });
    globe.frame();
    // Two paths, three dashes each, two triangles a dash.
    expect(dashes()?.count).toBe(2 * 3 * 6);
    expect(halo(globe)?.getObjectByName('extraction-halo-paths')?.renderOrder).toBe(-1);
    const named = [...globe.container.querySelectorAll<HTMLElement>('.is-path')];
    expect(named.map((name) => name.textContent)).toEqual(['Very high', 'Very low']);
    expect(named.map((name) => name.style.color)).toEqual([
      pathColour('SSP5-8.5'),
      pathColour('SSP1-1.9'),
    ]);
    // Another year moves the bands, not the paths: their corners are kept as they are.
    const kept = dashes();
    layer.update({ curve: whole, year: 1752, ahead: null });
    expect(dashes()).toBe(kept);
    expect(corners(halo(globe))).toBe(2 * 4 * 6);
    // Off and on again, they are drawn again.
    layer.update(null);
    layer.update({ curve: whole, year: 1752, ahead: null });
    expect(dashes()).not.toBe(kept);
    expect(dashes()?.count).toBe(2 * 3 * 6);
  });

  it('past today, draws the paths again as the year and the path picked change, and names the path (#2189)', () => {
    const globe = testHost();
    const layer = haloLayer(globe.host);
    const dashes = () =>
      (
        halo(globe)?.getObjectByName('extraction-halo-paths') as Mesh | undefined
      )?.geometry.getAttribute('position');
    const now = () => globe.container.querySelector<HTMLElement>('.is-now');
    layer.update({ curve: whole, year: 1754, ahead: null });
    globe.frame();
    const plain = dashes();
    expect(now()?.textContent).toBe('1754: 0.0 Gt of CO₂ a year\n100% of all emitted to 1754');
    layer.update({ curve: whole, year: 1754, ahead: { year: 1756, picked: 'SSP5-8.5' } });
    globe.frame();
    const at1756 = dashes();
    expect(at1756).not.toBe(plain);
    expect(at1756?.count).toBe(plain?.count);
    expect(now()?.textContent).toBe(
      '1756 · Very high path\n0.1 Gt of CO₂ a year\na scenario, not a forecast',
    );
    expect(now()?.classList.contains('is-ahead')).toBe(true);
    // In the path's colour: it is that path's figure, not the record's.
    expect(now()?.style.color).toBe(pathColour('SSP5-8.5'));
    // The same year and path: nothing is drawn again.
    layer.update({ curve: whole, year: 1754, ahead: { year: 1756, picked: 'SSP5-8.5' } });
    expect(dashes()).toBe(at1756);
    // Another year, then another path: drawn again each time.
    layer.update({ curve: whole, year: 1754, ahead: { year: 1757, picked: 'SSP5-8.5' } });
    const at1757 = dashes();
    expect(at1757).not.toBe(at1756);
    layer.update({ curve: whole, year: 1754, ahead: { year: 1757, picked: 'SSP1-1.9' } });
    expect(dashes()).not.toBe(at1757);
    expect(now()?.textContent).toBe(
      '1757 · Very low path\n0.0 Gt of CO₂ a year\na scenario, not a forecast',
    );
    // Back at today, the record's own figure returns.
    layer.update({ curve: whole, year: 1754, ahead: null });
    expect(now()?.textContent).toBe('1754: 0.0 Gt of CO₂ a year\n100% of all emitted to 1754');
  });

  it('lays the figure of a curve whose paths run close together over the Earth (#2184)', () => {
    for (const [width, height] of [
      [1200, 800],
      [375, 812],
    ] as const) {
      const globe = testHost(width, height);
      const layer = haloLayer(globe.host);
      const close = { ...whole, close: true };
      layer.update({ curve: close, year: 1757, ahead: { year: 1757, picked: 'SSP5-8.5' } });
      globe.frame();
      globe.frame();
      const now = globe.container.querySelector<HTMLElement>('.is-now');
      expect(now?.classList.contains('is-within')).toBe(true);
      expect(now?.hidden).toBe(false);
      layer.dispose?.();
    }
  });

  it('hides when off, draws nothing more until on again, and lets go of its parts', () => {
    const globe = testHost();
    const layer = haloLayer(globe.host);
    layer.update({ curve: record, year: 1754, ahead: null });
    layer.update(null);
    globe.frame();
    expect(halo(globe)?.visible).toBe(false);
    expect(globe.container.querySelectorAll('span')).toHaveLength(0);
    layer.dispose?.();
    expect(halo(globe)).toBeUndefined();
  });
});
