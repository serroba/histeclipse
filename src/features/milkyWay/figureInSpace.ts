/**
 * A constellation in 3D: its figure's stars placed at their own distances (`data/figureDepths`),
 * its lines between them, and where to see it from. On the sky its stars look equally far; out
 * here they are not, and the figure comes apart, lining up again only seen from near the Sun.
 *
 * Pure: no DOM.
 */

import { J2000_TO_GALACTIC } from '../../astro/galactic';
import type { Matrix3 } from '../../astro/matrix';
import type { DepthStar, DepthTable } from '../../data/figureDepths';
import type { Sky } from '../../data/sky';
import type { CultureIndex } from '../../data/skyCultures';
import { elementAt } from '../../util/arrays';
import type { GlobeCamera } from '../../state/viewState';
import { cameraAlong } from './galaxyViews';

/** A figure placed in space. */
export interface FigureInSpace {
  readonly name: string;
  /** Each star once, nearest first. */
  readonly stars: readonly DepthStar[];
  /** Its lines, star to star. */
  readonly segments: readonly (readonly [DepthStar, DepthStar])[];
}

/**
 * The figure from its runs of stars, each found in space or null where its distance is not
 * known (a run breaks there, as on the sky where a star is not in the catalogue). Null when not
 * one line is left.
 */
export function figureInSpace(
  name: string,
  runs: readonly (readonly (DepthStar | null)[])[],
): FigureInSpace | null {
  const segments: (readonly [DepthStar, DepthStar])[] = [];
  const stars = new Map<number, DepthStar>();
  for (const run of runs) {
    run.forEach((star, index) => {
      // The star before it on the run; none for the first.
      const before = run[index - 1];
      if (star === null || before === null || before === undefined) return;
      segments.push([before, star]);
      stars.set(before.hip, before);
      stars.set(star.hip, star);
    });
  }
  if (segments.length === 0) return null;
  return {
    name,
    stars: [...stars.values()].sort((a, b) => a.lightYears - b.lightYears),
    segments,
  };
}

/** How many of its stars are measured how well. */
export function certainties(figure: FigureInSpace): Record<DepthStar['certainty'], number> {
  const count = { sure: 0, rough: 0, least: 0 };
  for (const { certainty } of figure.stars) count[certainty] += 1;
  return count;
}

/** How far the camera stands back, in the farthest of the figure and the Sun from its middle. */
const STAND_BACK = 4.5;
/** How far it rises from beside the figure towards the Galaxy's north. */
const RISE_DEGREES = 30;

const [, , NORTH_POLE] = J2000_TO_GALACTIC;
const J2000: Matrix3 = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

type Triple = readonly [number, number, number];

/** The middle of the figure's stars, light-years from the Sun (J2000): where the camera looks. */
export function middleOf(figure: FigureInSpace): Triple {
  const count = figure.stars.length;
  return figure.stars.reduce<Triple>(
    ([x, y, z], { position: [px, py, pz] }) => [x + px / count, y + py / count, z + pz / count],
    [0, 0, 0],
  );
}

/**
 * Where to see the figure from, relative to its middle in J2000 axes (the camera orbits it): out
 * beside it and above the Galaxy's plane, so its stars are seen spread out in depth along their
 * lines of sight, the Sun at one side. Far enough back for the Sun and its stars with measured
 * distances to be in view (a star known only as at least so far is not waited for).
 */
export function vantage(figure: FigureInSpace): GlobeCamera {
  const middle = middleOf(figure);
  const measured = figure.stars.filter(({ certainty }) => certainty !== 'least');
  const reach = Math.max(
    Math.hypot(...middle),
    ...(measured.length > 0 ? measured : figure.stars).map(({ position }) =>
      Math.hypot(position[0] - middle[0], position[1] - middle[1], position[2] - middle[2]),
    ),
  );
  // Towards the figure: the mean of its stars' directions.
  const along = unit(
    figure.stars.reduce<Triple>(
      ([x, y, z], { position: [px, py, pz], lightYears }) => [
        x + px / lightYears,
        y + py / lightYears,
        z + pz / lightYears,
      ],
      [0, 0, 0],
    ),
  );
  // Up: the Galaxy's north, less any part along the figure; if the figure is at the pole, a way
  // across it (never naught there: the pole is not J2000's own). Beside: across both.
  const [n0, n1, n2] = NORTH_POLE;
  const dot = n0 * along[0] + n1 * along[1] + n2 * along[2];
  const across = [n0 - dot * along[0], n1 - dot * along[1], n2 - dot * along[2]];
  const up = Math.hypot(...across) > 1e-6 ? unit(across) : unit([along[1], -along[0], 0]);
  const beside = unit([
    along[1] * up[2] - along[2] * up[1],
    along[2] * up[0] - along[0] * up[2],
    along[0] * up[1] - along[1] * up[0],
  ]);
  const rise = (RISE_DEGREES * Math.PI) / 180;
  const [c, s] = [Math.cos(rise), Math.sin(rise)];
  return cameraAlong(
    [c * beside[0] + s * up[0], c * beside[1] + s * up[1], c * beside[2] + s * up[2]],
    STAND_BACK * reach,
    J2000,
  );
}

function unit(vector: readonly number[]): [number, number, number] {
  const [x = 0, y = 0, z = 0] = vector;
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

/** A modern figure (`sky.json`), by its id, its stars found by their Bright Star numbers. */
export function modernFigure(sky: Sky, id: string, depths: DepthTable): FigureInSpace | null {
  const figure = sky.constellations.find((constellation) => constellation.id === id);
  if (figure === undefined) return null;
  return figureInSpace(
    figure.name,
    figure.lines.map((run) => run.map((index) => depths.byHr(elementAt(sky.stars.hr, index)))),
  );
}

/** A sky culture's figure, by the end of its id, its stars found by their Hipparcos numbers. */
export function cultureFigure(
  file: CultureIndex,
  id: string,
  depths: DepthTable,
): FigureInSpace | null {
  const figure = file.constellations.find((constellation) => constellation.id.endsWith(` ${id}`));
  if (figure === undefined) return null;
  return figureInSpace(
    figure.common_name.english ?? id,
    figure.lines.map((run) =>
      run.map((star) => (typeof star === 'number' ? depths.byHip(star) : null)),
    ),
  );
}
