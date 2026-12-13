import { describe, expect, it } from 'vitest';

import { J2000_TO_GALACTIC } from '../../astro/galactic';
import type { Matrix3 } from '../../astro/matrix';
import served from '../../../public/data/figure-depths.json' with { type: 'json' };
import sky from '../../../public/data/sky.json' with { type: 'json' };
import { depthTable, type DepthStar, type FigureDepths } from '../../data/figureDepths';
import type { Sky } from '../../data/sky';
import type { CultureIndex } from '../../data/skyCultures';
import type { GlobeCamera } from '../../state/viewState';
import { certainties, cultureFigure, figureInSpace, modernFigure, vantage } from './figureInSpace';

type Triple = readonly [number, number, number];

const IDENTITY: Matrix3 = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/** A star at `lightYears` along `direction` (a unit vector), measured as `certainty` says. */
function star(
  hip: number,
  direction: Triple,
  lightYears: number,
  certainty: DepthStar['certainty'] = 'sure',
): DepthStar {
  return {
    hip,
    vmag: 3,
    position: [direction[0] * lightYears, direction[1] * lightYears, direction[2] * lightYears],
    lightYears,
    certainty,
    range: [lightYears * 0.9, certainty === 'least' ? null : lightYears * 1.1],
  };
}

/** The camera's direction from Earth, in the frame `cameraAlong` was given (here J2000). */
function directionOf({ target: { latitude, longitude } }: GlobeCamera): Triple {
  const [lat, lon] = [(latitude * Math.PI) / 180, (longitude * Math.PI) / 180];
  return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
}

const depths = depthTable(served as unknown as FigureDepths);

describe('a figure placed in space', () => {
  it('draws a line between each two stars found, breaking a run where one is not', () => {
    const a = star(1, [1, 0, 0], 50);
    const b = star(2, [0.9, 0.1, 0], 10);
    const c = star(3, [0.9, 0, 0.1], 300, 'rough');
    const d = star(4, [1, 0.1, 0.1], 40);
    const figure = figureInSpace('Test', [
      [a, b, null, c],
      [b, c, d],
    ]);
    expect(figure?.segments.map(([from, to]) => [from.hip, to.hip])).toEqual([
      [1, 2],
      [2, 3],
      [3, 4],
    ]);
    // Each star once, nearest first.
    expect(figure?.stars.map(({ hip }) => hip)).toEqual([2, 4, 1, 3]);
    expect(certainties(figure ?? { name: '', stars: [], segments: [] })).toEqual({
      sure: 3,
      rough: 1,
      least: 0,
    });
  });

  it('is nothing without a line', () => {
    expect(figureInSpace('Alone', [[star(1, [1, 0, 0], 5)], [null, null], []])).toBeNull();
  });
});

describe('where a figure is seen from', () => {
  it('stands back four times its farthest measured star, above the plane, looking at the Sun', () => {
    const figure = figureInSpace('Test', [
      [star(1, [1, 0, 0], 100), star(2, [1, 0, 0], 200, 'rough'), star(3, [1, 0, 0], 900, 'least')],
    ]);
    if (figure === null) throw new Error('expected a figure');
    const camera = vantage(figure, IDENTITY);
    // 4 × 200 light-years, in Earth radii: the least distance is not counted.
    const radii = (4 * 200 * 9_460_730_472_580.8) / 6378.137;
    expect(camera.distance / radii).toBeCloseTo(1, 3);
    // Off its line of sight, towards the Galaxy's north.
    const seen = directionOf(camera);
    const [, , north] = J2000_TO_GALACTIC;
    const towards = seen[0];
    expect(towards).toBeGreaterThan(0.5);
    expect(towards).toBeLessThan(0.99);
    expect(seen[0] * north[0] + seen[1] * north[1] + seen[2] * north[2]).toBeGreaterThan(north[0]);
  });

  it('takes all its stars when none is measured, and still rises for a figure at the pole', () => {
    const [, , pole] = J2000_TO_GALACTIC;
    const figure = figureInSpace('Pole', [
      [star(1, pole, 400, 'least'), star(2, pole, 800, 'least')],
    ]);
    if (figure === null) throw new Error('expected a figure');
    const camera = vantage(figure, IDENTITY);
    const radii = (4 * 800 * 9_460_730_472_580.8) / 6378.137;
    expect(camera.distance / radii).toBeCloseTo(1, 3);
    const seen = directionOf(camera);
    const dot = seen[0] * pole[0] + seen[1] * pole[1] + seen[2] * pole[2];
    expect(dot).toBeCloseTo(Math.cos((35 * Math.PI) / 180), 3);
  });
});

describe('figures from their files', () => {
  it('finds Orion among the modern figures, its stars by their Bright Star numbers', () => {
    const orion = modernFigure(sky as Sky, 'Ori', depths);
    expect(orion?.name).toBe('Orion');
    expect(orion?.stars.length).toBeGreaterThan(15);
    // Bellatrix, the nearest of its bright stars, is about 250 light-years off; Rigel 860.
    const far = orion?.stars.at(-1)?.lightYears ?? 0;
    expect(far).toBeGreaterThan(800);
    expect(modernFigure(sky as Sky, 'Nope', depths)).toBeNull();
  });

  it('finds a culture’s figure by the end of its id, its stars by their Hipparcos numbers', () => {
    // Sirius (HIP 32349) to Mirzam (HIP 30324); a name not a number breaks the run.
    const file = {
      constellations: [
        {
          id: 'CON test 001',
          common_name: { english: 'Wolf' },
          lines: [[32349, 30324, 'thuban', 33579]],
        },
        { id: 'CON test 002', common_name: {}, lines: [[32349, 30324]] },
      ],
    } as unknown as CultureIndex;
    const wolf = cultureFigure(file, '001', depths);
    expect(wolf?.name).toBe('Wolf');
    expect(wolf?.segments).toHaveLength(1);
    expect(wolf?.stars.map(({ hip }) => hip)).toEqual([32349, 30324]);
    // Unnamed in English: called by its id.
    expect(cultureFigure(file, '002', depths)?.name).toBe('002');
    expect(cultureFigure(file, '003', depths)).toBeNull();
  });
});
