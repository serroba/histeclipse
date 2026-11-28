import { type BufferGeometry, LineLoop, type Material, Mesh, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';

import { FAR_RINGS, lineOpacity, SHEET_OPACITY } from './planetRings';
import { circle, ringLines } from './ringLines';
import { EARTH_RADIUS_KM } from './spaceFrame';

type Drawn = Object3D & { readonly geometry: BufferGeometry; readonly material: Material };
const loopsOf = (children: readonly Object3D[]): Drawn[] =>
  children.filter(
    (child): child is LineLoop<BufferGeometry, Material> => child instanceof LineLoop,
  );
const bandsOf = (children: readonly Object3D[]): Drawn[] =>
  children.filter((child): child is Mesh<BufferGeometry, Material> => child instanceof Mesh);

describe('ring lines (#1329)', () => {
  it('Given a radius, Then a circle in the x–z plane: the planet’s equator', () => {
    const points = circle(2, 4);
    expect(points).toHaveLength(12);
    const rounded = points.map((value) => Math.round(value * 1e9) / 1e9 + 0);
    expect(rounded).toEqual([2, 0, 0, 0, 0, 2, -2, 0, 0, 0, 0, -2]);
  });

  it('Given Uranus, Then ten loops, each at its ring’s distance in Earth radii', () => {
    const group = ringLines('uranus');
    expect(group.children).toHaveLength(10);
    const loops = loopsOf(group.children);
    expect(loops).toHaveLength(10);
    const outermost = loops.at(-1);
    const position = outermost?.geometry.getAttribute('position');
    expect(position?.count).toBe(256);
    expect(position?.getX(0)).toBeCloseTo(51_149 / EARTH_RADIUS_KM, 5);
    expect(position?.getY(17)).toBe(0);
    expect(outermost?.material).toMatchObject({
      transparent: true,
      depthWrite: false,
      opacity: lineOpacity(1.4),
    });
  });

  it('Given Neptune, Then its two sheets as bands beneath its three lines', () => {
    const group = ringLines('neptune');
    const bands = bandsOf(group.children);
    const loops = loopsOf(group.children);
    expect(bands).toHaveLength(FAR_RINGS.neptune.sheets.length);
    expect(loops).toHaveLength(3);
    // The bands come first, so the lines are drawn over them.
    expect(group.children.slice(0, 2)).toEqual(bands);
    for (const band of bands) {
      expect(band.material).toMatchObject({ opacity: SHEET_OPACITY, depthWrite: false });
      // Flat in the equator: no height.
      band.geometry.computeBoundingBox();
      expect(band.geometry.boundingBox?.max.y).toBeCloseTo(0, 9);
    }
    bands[1]?.geometry.computeBoundingSphere();
    expect(bands[1]?.geometry.boundingSphere?.radius).toBeCloseTo(57_200 / EARTH_RADIUS_KM, 4);
  });
});
