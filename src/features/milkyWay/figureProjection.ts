/** Orbit the actual Hipparcos positions, starting on the observer's line of sight.
 * The camera backs out as it turns. Fit after projection so the controls never
 * cover a star, even for a very long figure on a narrow screen. */
import { Vector3 } from 'three';
import type { Vector3 as Triple } from '../../astro/matrix';
import type { DepthStar } from '../../data/figureDepths';
import type { FigureInSpace } from './figureInSpace';

export interface Spot {
  x: number;
  y: number;
}

function basis(stars: readonly DepthStar[], zenith: Triple) {
  const forward = new Vector3();
  for (const star of stars) forward.add(new Vector3(...star.position).normalize());
  forward.normalize();
  const right = forward.clone().cross(new Vector3(...zenith));
  if (right.lengthSq() < 1e-10)
    right.crossVectors(
      forward,
      Math.abs(forward.z) < 0.9 ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0),
    );
  right.normalize();
  return { forward, right, up: right.clone().cross(forward) };
}

function fit(points: Spot[], width: number, height: number) {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const w = Math.max(...xs) - left;
  const h = Math.max(...ys) - top;
  const pad = Math.min(48, width / 6, height / 6);
  const scale = Math.min(
    (width - 2 * pad) / Math.max(w, 1e-9),
    (height - 2 * pad) / Math.max(h, 1e-9),
  );
  for (const p of points) {
    p.x = width / 2 + (p.x - left - w / 2) * scale;
    p.y = height / 2 + (p.y - top - h / 2) * scale;
  }
}

/** Zero is the familiar sky. At 90 degrees distance runs towards the upper
 * right, along the long dimension of this particular screen. */
export function figureProjection(figure: FigureInSpace, zenith: Triple) {
  const { forward, right, up } = basis(figure.stars, zenith);
  const reach = Math.max(...figure.stars.map((star) => star.lightYears));
  const middle = reach / 2;
  const positions = figure.stars.map((star) => {
    const v = new Vector3(...star.position);
    return { star, x: v.dot(right), y: v.dot(up), z: v.dot(forward) - middle };
  });
  return (degrees: number, width: number, height: number): Map<number, Spot> => {
    const diagonal = Math.min(1.32, Math.atan2(height, width) * 1.18);
    const dx = Math.cos(diagonal);
    const dy = Math.sin(diagonal);
    const a = (degrees * Math.PI) / 180;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const points = new Map<number, Spot>();
    for (const { star, x, y, z } of positions) {
      const along = x * dx + y * dy;
      const across = y * dx - x * dy;
      const side = along * c + z * s;
      // Match the sky's stereographic projection at departure (r + z).
      // Ease into perspective as the camera leaves the observer.
      const depth = middle + reach * s + z * c - along * s;
      const distance = Math.max(reach * 1e-10, depth + (1 - s) * Math.hypot(side, across, depth));
      points.set(star.hip, {
        x: (side * dx - across * dy) / distance,
        y: -(side * dy + across * dx) / distance,
      });
    }
    fit([...points.values()], width, height);
    return points;
  };
}
