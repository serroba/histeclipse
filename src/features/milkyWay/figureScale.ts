import { railScale, stopsFor, evenTrack } from '../../ui/railScale';
import { EARTH_RADIUS_KM } from '../../globe/spaceFrame';
import { KM_PER_MLY } from '../../globe/galaxyProjection';

export const GALAXY = 180;
export const UNIVERSE = 540;
// Once the Sun and core merge, the return target is our entire galaxy.
export const HOME = 200;
const earth = railScale('earth', 1.008);
const track = evenTrack(
  earth.galaxy,
  earth.far,
  stopsFor(earth).filter((s) => s.distance >= earth.galaxy),
);
export const figureStops = [
  { label: 'From Earth', value: 0 },
  { label: '3D stars', value: 90 },
  ...track.stops.map((s) => ({
    label: s.compactLabel ?? s.label,
    value: Math.round(GALAXY + (UNIVERSE - GALAXY) * track.position(s.distance)),
  })),
];

export function stopIndex(value: number): number {
  return figureStops.reduce(
    (best, s, i) =>
      Math.abs(s.value - value) < Math.abs((figureStops[best]?.value ?? 0) - value) ? i : best,
    0,
  );
}

// At the seam each constellation has its own stand-off. Keep it exactly,
// converging on the shared distance scale before the Local Group.
export function outerDepth(value: number, start: number): number {
  const t = (value - GALAXY) / (UNIVERSE - GALAXY);
  const distance = (track.distance(t) * EARTH_RADIUS_KM * 1e6) / KM_PER_MLY;
  const initial = (earth.galaxy * EARTH_RADIUS_KM * 1e6) / KM_PER_MLY;
  return distance * (start / initial) ** Math.max(0, 1 - 5 * t);
}

export function spanText(across: number): string {
  const unit = across >= 1e9 ? 1e9 : across >= 1e6 ? 1e6 : 1;
  const value = Number((across / unit).toPrecision(2)).toLocaleString('en');
  return '≈ ' + value + (unit === 1e9 ? ' billion' : unit === 1e6 ? ' million' : '') + ' ly across';
}
