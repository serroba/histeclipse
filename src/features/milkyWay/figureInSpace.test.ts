import { describe, expect, it } from 'vitest';

import { J2000_TO_GALACTIC } from '../../astro/galactic';
import served from '../../../public/data/figure-depths.json' with { type: 'json' };
import sky from '../../../public/data/sky.json' with { type: 'json' };
import { depthTable, type DepthStar, type FigureDepths } from '../../data/figureDepths';
import type { Sky } from '../../data/sky';
import type { CultureIndex } from '../../data/skyCultures';
import type { GlobeCamera } from '../../state/viewState';
import {
  certainties,
  cultureFigure,
  figureInSpace,
  middleOf,
  modernFigure,
  vantage,
} from './figureInSpace';

type Triple = readonly [number, number, number];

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

/** The camera's direction from the figure's middle, in J2000 axes. */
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
  const RADII_PER_LY = 9_460_730_472_580.8 / 6378.137;
  const dot = (a: Triple, b: Triple) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  it('looks at its middle from beside it, above the plane, back far enough for the Sun', () => {
    const figure = figureInSpace('Test', [
      [
        star(1, [1, 0, 0], 100),
        star(2, [1, 0, 0], 300, 'rough'),
        star(3, [1, 0, 0], 2000, 'least'),
      ],
    ]);
    if (figure === null) throw new Error('expected a figure');
    expect(middleOf(figure)).toEqual([800, 0, 0]);
    const camera = vantage(figure);
    // The farthest of the Sun and its measured stars from the middle: the Sun, 800 ly; 4.5 times.
    expect(camera.distance / (4.5 * 800 * RADII_PER_LY)).toBeCloseTo(1, 6);
    // Across its line of sight, 30° up towards the Galaxy's north.
    const seen = directionOf(camera);
    const [, , north] = J2000_TO_GALACTIC;
    expect(dot(seen, [1, 0, 0])).toBeCloseTo(0, 6);
    const up = Math.hypot(north[1], north[2]);
    expect(dot(seen, [0, north[1] / up, north[2] / up])).toBeCloseTo(0.5, 6);
  });

  it('takes all its stars when none is measured, and still finds a way up at the pole', () => {
    const [, , pole] = J2000_TO_GALACTIC;
    const figure = figureInSpace('Pole', [
      [star(1, pole, 400, 'least'), star(2, pole, 800, 'least')],
    ]);
    if (figure === null) throw new Error('expected a figure');
    const camera = vantage(figure);
    expect(camera.distance / (4.5 * 600 * RADII_PER_LY)).toBeCloseTo(1, 6);
    expect(dot(directionOf(camera), pole)).toBeCloseTo(0, 6);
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
