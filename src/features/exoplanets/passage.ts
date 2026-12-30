import { Vector3 } from 'three';
import type { StarPoints } from '../../data/nearbyStars';
import { valueAt } from '../../util/arrays';

/** Keep the disc the same size where the flight and the 3D camera meet. */
export function flightRadius(w: number, h: number, fraction: number): number {
  return 3 + Math.min(w, h) * 0.034 * fraction ** 12;
}

/** A fixed, north-up camera frame. Depth along the flight is in light-years. */
export function bearings(
  points: StarPoints,
  target: number,
): {
  distance: number;
  positions: Float32Array;
} {
  const axis = new Vector3().fromArray(points.positions, target * 3);
  const distance = axis.length();
  axis.normalize();
  const right = new Vector3(axis.y, -axis.x, 0);
  if (right.lengthSq() === 0) right.set(1, 0, 0);
  right.normalize();
  const up = right.clone().cross(axis);
  const positions = new Float32Array(points.positions.length);
  const v = new Vector3();
  for (let i = 0; i < positions.length; i += 3) {
    v.fromArray(points.positions, i);
    positions[i] = v.dot(right);
    positions[i + 1] = v.dot(up);
    positions[i + 2] = v.dot(axis);
  }
  return { distance, positions };
}

export function sunMagnitude(lightYears: number): number {
  return 4.83 + 5 * Math.log10(lightYears / 32.61563777);
}

function tint(points: StarPoints, i: number) {
  const channel = (c: number) => String(Math.round(255 * valueAt(points.colours, i + c)));
  return 'rgb(' + channel(0) + ' ' + channel(1) + ' ' + channel(2) + ')';
}

/** A perspective projection of the measured stars. Project only the forward
 * hemisphere, recalculating brightness from the camera, even when scrubbing. */
export function passage(
  canvas: HTMLCanvasElement,
  points: StarPoints,
  target: number,
  names: ReadonlyMap<number, string>,
): { distance: number; draw: (fraction: number) => void } | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const { distance, positions } = bearings(points, target);
  const colours = new Map<number, string>();
  function colour(i: number) {
    const rgb = colours.get(i) ?? tint(points, i);
    colours.set(i, rgb);
    return rgb;
  }
  return {
    distance,
    draw(fraction) {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      const ratio = Math.min(2, window.devicePixelRatio);
      if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
      }
      ctx.setTransform(ratio, 0, 0, ratio, (w * ratio) / 2, (h * ratio) / 2);
      ctx.clearRect(-w / 2, -h / 2, w, h);
      const travel = distance * fraction;
      const focal = Math.max(w, h) * 0.63;
      const labels: [number, number, string][] = [];
      for (let i = 0; i < positions.length; i += 3) {
        const z = valueAt(positions, i + 2) - travel;
        if (z <= 0 || i === 3 * target) continue;
        const x = valueAt(positions, i),
          y = -valueAt(positions, i + 1);
        const u = (x * focal) / z,
          v = (y * focal) / z;
        if (Math.abs(u) > w / 2 || Math.abs(v) > h / 2) continue;
        const mag =
          valueAt(points.absolute, i / 3) +
          2.5 * Math.log10((x * x + y * y + z * z) / 32.61563777 ** 2);
        if (mag >= 9) continue;
        const size = Math.max(0.95, 2.8 - mag * 0.26);
        ctx.globalAlpha = Math.min(1, (9 - mag) * 0.24);
        ctx.fillStyle = colour(i);
        ctx.fillRect(u - size / 2, v - size / 2, size, size);
        const name = names.get(i / 3);
        if (name !== undefined && mag < 5) labels.push([u, v, name]);
      }
      ctx.globalAlpha = 1;
      landmarks(ctx, labels, w, h);
      const radius = flightRadius(w, h, fraction);
      const rgb = colour(target * 3);
      ctx.shadowColor = rgb;
      ctx.shadowBlur = 12 * ratio;
      ctx.fillStyle = rgb;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    },
  };
}

function landmarks(
  ctx: CanvasRenderingContext2D,
  labels: [number, number, string][],
  w: number,
  h: number,
) {
  ctx.font = 'italic 12px system-ui';
  ctx.fillStyle = '#98b5d9';
  const used: [number, number][] = [
    [0, 0],
    [0, 40],
  ];
  for (const [x, y, name] of labels) {
    if (
      x < 6 - w / 2 ||
      x + ctx.measureText(name).width + 12 > w / 2 ||
      y < 124 - h / 2 ||
      y > h / 2 - 164
    )
      continue;
    if (used.some(([a, b]) => Math.abs(a - x) < 110 && Math.abs(b - y) < 36)) continue;
    ctx.fillText(name, x + 7, y + 4);
    used.push([x, y]);
    if (used.length === 7) break;
  }
}
