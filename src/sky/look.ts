/** Turning and zooming the observer's view, and choosing what the sky view draws. */

import type { Constellation } from '../data/sky';
import { SKY_FOV_RANGE, type Figures, type SkyLook } from '../state/viewState';

/** How far below the horizon the view may tilt: enough to see the ground, not to get lost. */
export const LOWEST_LOOK = -30;

/** Unit vector of a look in the horizon frame: x east, y north, z up. */
export function lookDirection({ azimuth, altitude }: SkyLook): [number, number, number] {
  const az = (azimuth * Math.PI) / 180;
  const alt = (altitude * Math.PI) / 180;
  return [Math.sin(az) * Math.cos(alt), Math.cos(az) * Math.cos(alt), Math.sin(alt)];
}

/**
 * Turn the view by a drag of `dx`, `dy` pixels on a view `height` pixels tall: the sky moves
 * with the pointer, so dragging right turns the view left (west, facing south).
 */
export function dragLook(look: SkyLook, dx: number, dy: number, height: number): SkyLook {
  const degreesPerPixel = look.fov / Math.max(height, 1);
  const azimuth = (((look.azimuth - dx * degreesPerPixel) % 360) + 360) % 360;
  const altitude = Math.min(90, Math.max(LOWEST_LOOK, look.altitude + dy * degreesPerPixel));
  return { ...look, azimuth, altitude };
}

/** Zoom by a factor on the field of view (below 1 zooms in), within the allowed range. */
export function zoomLook(look: SkyLook, factor: number): SkyLook {
  const fov = Math.min(SKY_FOV_RANGE.max, Math.max(SKY_FOV_RANGE.min, look.fov * factor));
  return { ...look, fov };
}

/**
 * The look a share `t` (0 to 1) of the way from one look to another: turning the short way
 * round, and zooming at an even pace in the field's ratio, so closing in feels steady.
 */
export function lookBetween(from: SkyLook, to: SkyLook, t: number): SkyLook {
  const turn = ((((to.azimuth - from.azimuth) % 360) + 540) % 360) - 180;
  return {
    azimuth: (((from.azimuth + turn * t) % 360) + 360) % 360,
    altitude: from.altitude + (to.altitude - from.altitude) * t,
    fov: from.fov * (to.fov / from.fov) ** t,
  };
}

/** A look rounded as the link writes it, so the view and the link agree. */
export function roundLook({ azimuth, altitude, fov }: SkyLook): SkyLook {
  const tenth = (value: number) => Math.round(value * 10) / 10;
  return { azimuth: tenth(azimuth) % 360, altitude: tenth(altitude), fov: tenth(fov) };
}

/**
 * A gesture sends the current direction back rounded for the link. Keep the camera still
 * for that echo, but let an eclipse move it by less than a tenth of a degree (#1182).
 */
export function echoesLook(next: SkyLook, current: SkyLook): boolean {
  if (next === current) return true;
  const rounded = roundLook(current);
  return (
    next.azimuth === rounded.azimuth &&
    next.altitude === rounded.altitude &&
    next.fov === rounded.fov
  );
}

/** The constellations whose figures and names are drawn. */
/** What drawing a figure needs: its rank (1 = best known) and its runs of star indices. */
export type Figure = Pick<Constellation, 'name' | 'id'> & {
  readonly rank: number;
  readonly lines: readonly (readonly number[])[];
  /** The name in the culture's own script, if any. */
  readonly native?: string;
};

export function shownConstellations<F extends Figure>(
  constellations: readonly F[],
  figures: Figures,
): readonly F[] {
  if (figures === 'none') return [];
  return figures === 'all' ? constellations : constellations.filter(({ rank }) => rank === 1);
}

/** A figure's runs of stars as pairs of star indices, one pair per line segment. */
export function figureSegments(constellations: readonly Figure[]): [number, number][] {
  const segments: [number, number][] = [];
  for (const { lines } of constellations) {
    for (const run of lines) {
      for (let i = 1; i < run.length; i++) {
        const from = run[i - 1];
        const to = run[i];
        if (from !== undefined && to !== undefined) segments.push([from, to]);
      }
    }
  }
  return segments;
}

/** The eight compass points, for labels along the horizon. */
export const COMPASS: readonly (readonly [string, number])[] = [
  ['N', 0],
  ['NE', 45],
  ['E', 90],
  ['SE', 135],
  ['S', 180],
  ['SW', 225],
  ['W', 270],
  ['NW', 315],
];

/** The compass point nearest an azimuth, to describe where the view faces. */
export function compassPoint(azimuth: number): string {
  const index = Math.round((((azimuth % 360) + 360) % 360) / 45) % 8;
  return COMPASS[index]?.[0] ?? 'N';
}
