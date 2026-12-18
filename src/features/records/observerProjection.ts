import { LONGEST_SPAN, project, projectionFrame, toPixels, widestFov } from '../../sky/projection';
import type { SkyLook } from '../../state/viewState';

export interface ObserverBounds {
  width: number;
  height: number;
  top: number;
  bottom: number;
}

type BodyDirection = Pick<SkyLook, 'azimuth' | 'altitude'>;
const DEG = Math.PI / 180;

/** Frame both the horizon and the object if possible. On short screens or when
 * looking almost overhead, favour the object on entry. The Horizon button
 * instead prioritises bringing the observer’s immediate surroundings into view. */
export function fromGround(
  body: BodyDirection,
  bounds: ObserverBounds,
  priority: 'object' | 'horizon' = 'object',
): SkyLook {
  const { width, height, top, bottom } = bounds;
  const altitude = Math.max(0, body.altitude);
  const extent = Math.min(height > width ? LONGEST_SPAN : 119, Math.max(88, altitude * 1.47 + 12));
  const scale = Math.tan((extent * DEG) / 4);
  const aspect = Math.min(1, width / Math.max(1, height));
  const fov = (4 * Math.atan(scale * aspect)) / DEG;
  const room = Math.max(0, height - top - bottom - 72);
  const above = (2 * Math.atan((room * scale) / Math.max(1, height))) / DEG;
  const aim = Math.max(6, altitude * 0.485 - 1, altitude - above);
  return {
    azimuth: body.azimuth,
    altitude: priority === 'horizon' ? Math.min(aim, above) : aim,
    fov,
  };
}

/** Rotate an azimuth and altitude into the native sky camera's coordinates,
 * then use its stereographic projection for the marker and foreground alike. */
export function observerProjection(bounds: ObserverBounds, look: SkyLook): ObserverProjection {
  const { width, height, top, bottom } = bounds;
  const fov = Math.min(widestFov(width, height), look.fov);
  const frame = projectionFrame(fov, width, height, top, bottom);
  const tilt = Math.min(look.altitude, 89.9) * DEG;
  const c = Math.cos(tilt),
    s = Math.sin(tilt);
  function xy(azimuth: number, altitude: number) {
    const angle = (azimuth - look.azimuth) * DEG;
    const right = Math.sin(angle) * Math.cos(altitude * DEG);
    const forward = Math.cos(angle) * Math.cos(altitude * DEG);
    const up = Math.sin(altitude * DEG);
    const ndc = project(frame, [right, up * c - forward * s, -(forward * c + up * s)]);
    return ndc && toPixels(ndc, width, height);
  }
  return { ...bounds, ...look, fov, xy };
}

export interface ObserverProjection extends ObserverBounds, SkyLook {
  xy: (azimuth: number, altitude: number) => readonly [number, number] | null;
}
