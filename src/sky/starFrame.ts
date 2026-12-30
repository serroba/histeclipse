import { Vector3 } from 'three';
import { apparentMagnitude, horizontal } from './horizon';
import { toPixels } from './projection';
import { pickBody, type TapTarget } from './skyTap';

export interface StarSpot {
  x: number;
  y: number;
  altitude: number;
  azimuth: number;
}

export interface StarFrame {
  top: number;
  bottom: number;
  spot(index: number): StarSpot | null;
}

/** Read the same positions and brightness limit as the points shader. The Sun, Moon and
 * planets keep their whole tap area, even when a star passes behind one of them. */
export function starFrame(
  field: {
    positions: Float32Array;
    magnitudes: readonly number[];
    limit: number;
    project: (position: Vector3) => readonly [number, number] | null;
    bodies: readonly TapTarget[];
    perDegree: number;
  },
  width: number,
  height: number,
  insets: { top: number; bottom: number },
): StarFrame {
  const point = new Vector3();
  const bottom = height - insets.bottom;
  return {
    top: insets.top,
    bottom,
    spot(index) {
      point.fromArray(field.positions, 3 * index);
      if (point.y <= 0) return null;
      const ndc = field.project(point);
      if (!ndc) return null;
      const [x, y] = toPixels(ndc, width, height);
      if (x < 22 || x > width - 22 || y < insets.top + 22 || y > bottom - 22) return null;
      const where = horizontal([point.x, -point.z, point.y]);
      if (apparentMagnitude(field.magnitudes[index] ?? 99, where.altitude) >= field.limit)
        return null;
      if (pickBody(field.bodies, x, y, field.perDegree)) return null;
      return { x, y, ...where };
    },
  };
}
