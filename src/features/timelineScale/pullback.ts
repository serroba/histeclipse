import { HORIZON, mlyFromMpcOverH } from '../../astro/expansion';
import { KM_PER_MLY } from '../../globe/galaxyProjection';
import { NARROW_SIDE_FOV_DEGREES } from '../../globe/projection';
import { EARTH_RADIUS_KM } from '../../globe/spaceFrame';
import { CAMERA_DISTANCE_RANGE } from '../../state/viewState';

/** Width of the simulated slice today, in millions of light-years. */
export const BOX_MLY = mlyFromMpcOverH(100);
export const DIAMETER = (2 * HORIZON).toFixed(1) + ' billion light-years';
const radiiPerMly = KM_PER_MLY / EARTH_RADIUS_KM;
const lens = 0.5 / Math.tan((NARROW_SIDE_FOV_DEGREES * Math.PI) / 360);

export function smooth(from: number, to: number, value: number): number {
  const f = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return f * f * (3 - 2 * f);
}

/** Ease into roughly constant octaves per second, then come to rest before
 * releasing the controls. This is camera travel, all at the same cosmic age. */
export const TRAVEL = 8.8;
function travel(seconds: number) {
  const t = Math.min(TRAVEL, Math.max(0, seconds));
  const ramp = 1.6;
  const brake = 2.6;
  const span = TRAVEL - (ramp + brake) / 2;
  if (t < ramp) return (t * t) / (2 * ramp * span);
  if (t > TRAVEL - brake) return 1 - (TRAVEL - t) ** 2 / (2 * brake * span);
  return (t - ramp / 2) / span;
}

/** Match the map's focal plane to the slice at the start of the pullback.
 * Only their scales correspond. The simulated region has no sky coordinates. */
export function pullbackAt(
  seconds: number,
  width: number,
  height: number,
  startWidth = 4,
): {
  distance: number;
  range: number;
  scale: number;
  boxWidth: number;
  short: number;
} {
  const long = Math.max(1, width, height);
  const short = Math.max(1, Math.min(width, height));
  const focal = lens * short;
  const start = (BOX_MLY * focal * radiiPerMly) / (startWidth * long);
  const end = CAMERA_DISTANCE_RANGE.max;
  const f = travel(seconds);
  const distance = f === 1 ? end : start * (end / start) ** f;
  const range = distance / radiiPerMly;
  const scale = focal / range;
  const boxWidth = (BOX_MLY * scale) / long;
  return { distance, range, scale, boxWidth, short };
}
