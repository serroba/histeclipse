import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { equatorial } from '../../../globe/galaxyProjection';
import {
  acrossView,
  M87_NUCLEUS,
  M87_PICTURES,
  placeNested,
  shownAt,
  standOffFor,
} from './m87Pictures';

const DISTANCE = 54.8;
const ARCSEC = Math.PI / 648_000;
const nucleus = equatorial(M87_NUCLEUS.ra, M87_NUCLEUS.dec, DISTANCE);

/** Widths of the view from the whole galaxy in to the black hole, arcseconds. */
const WAY_IN = Array.from({ length: 400 }, (_, step) => 200 * (0.000_06 / 200) ** (step / 399));

describe('the pictures nested round M87’s black hole', () => {
  it.each(M87_PICTURES)('lays $id with the nucleus in it on M87’s', (picture) => {
    const { centre, right, up } = placeNested(picture, DISTANCE);
    const [across, down] = picture.core;
    const core = centre
      .clone()
      .addScaledVector(right, 2 * across - 1)
      .addScaledVector(up, 1 - 2 * down);
    // Within a thousandth of the picture's own width.
    expect(core.distanceTo(nucleus)).toBeLessThan(0.002 * right.length());
    expect((2 * right.length()) / (DISTANCE * ARCSEC)).toBeCloseTo(picture.width, 3);
  });

  it('has each give way to a smaller one, all the way in, but for the stretch with none', () => {
    const widths = M87_PICTURES.map(({ width }) => width);
    expect(widths).toEqual(widths.toSorted((a, b) => b - a));
    const bare = WAY_IN.filter((across) =>
      M87_PICTURES.every((picture) => shownAt(picture, across) < 0.5),
    );
    expect(Math.max(...bare)).toBeLessThan(1);
    expect(Math.min(...bare)).toBeGreaterThan(0.05);
  });

  it('never jumps: a picture comes and goes little by little', () => {
    for (const picture of M87_PICTURES) {
      const shown = WAY_IN.map((across) => shownAt(picture, across));
      for (const [step, weight] of shown.entries())
        expect(Math.abs(weight - (shown[step - 1] ?? weight))).toBeLessThan(0.12);
      expect(Math.max(...shown)).toBe(1);
    }
    const shownAtEnd = M87_PICTURES.map((picture) => shownAt(picture, 0.000_1));
    expect(shownAtEnd).toEqual([0, 0, 0, 0, 1]);
  });

  it('stands the camera off as far as the view asked for needs', () => {
    for (const across of [116, 1, 0.000_11]) {
      const eye = nucleus.clone().multiplyScalar(1 - standOffFor(across, DISTANCE) / DISTANCE);
      // A millionth of the way at its closest: as near as numbers from Earth can say.
      expect(acrossView(eye, nucleus) / across).toBeCloseTo(1, 3);
    }
    expect(acrossView(new Vector3(), nucleus)).toBeGreaterThan(100_000);
  });
});
