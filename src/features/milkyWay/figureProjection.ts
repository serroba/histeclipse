/** A single observer for the sky, the measured stars and the Galaxy.
 * All distances are in light-years relative to the Sun on J2000 axes. */
import { Matrix4, Quaternion, Vector3 } from 'three';
import { GALAXY, outerDepth } from './figureScale';
import { J2000_TO_GALACTIC } from '../../astro/galactic';
import { LY_PER_KPC, R0_KPC, Z_SUN_PC } from '../../astro/milkyWay';
import type { Vector3 as Triple } from '../../astro/matrix';
import type { Move } from './figureCamera';
import type { FigureInSpace } from './figureInSpace';

export interface Spot {
  x: number;
  y: number;
}
export interface FigureFrame {
  view: Matrix4;
  stereo: number;
  scale: number;
  offset: Spot;
  stars: Map<number, Spot>;
  sun: Spot;
  core: Spot;
  grouped: boolean;
  step: number;
  across: number;
}

const [gx, gy, gz] = J2000_TO_GALACTIC.map((axis) => new Vector3(...axis)) as [
  Vector3,
  Vector3,
  Vector3,
];
const galacticCentre = gx
  .clone()
  .multiplyScalar(R0_KPC * LY_PER_KPC)
  .addScaledVector(gz, (-Z_SUN_PC.value * LY_PER_KPC) / 1000);

// The model's X is Galactic longitude 90°, its Y runs out towards the Sun.
export const galaxyToSky = new Matrix4()
  .makeBasis(gy, gx.clone().negate(), gz)
  .scale(new Vector3().setScalar(LY_PER_KPC))
  .setPosition(galacticCentre);
const above = new Quaternion()
  .setFromRotationMatrix(new Matrix4().makeBasis(gy.clone().negate(), gx, gz))
  .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.42));

function earthView(figure: FigureInSpace, zenith: Triple) {
  const forward = new Vector3();
  for (const star of figure.stars) forward.add(new Vector3(...star.position).normalize());
  forward.normalize();
  const right = forward.clone().cross(new Vector3(...zenith));
  if (right.lengthSq() < 1e-10)
    right.crossVectors(
      forward,
      Math.abs(forward.z) < 0.9 ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0),
    );
  right.normalize();
  const up = right.clone().cross(forward);
  const facing = new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(right, up, forward.clone().negate()),
  );
  return { forward, facing };
}

// Retain the horizon orientation at departure and use the long diagonal
// to separate stars along the same line of sight on narrow screens.
function frame(figure: FigureInSpace, zenith: Triple) {
  const { forward, facing } = earthView(figure, zenith);
  const reach = Math.max(...figure.stars.map((s) => s.lightYears));
  const pivot = forward.clone().multiplyScalar(reach / 2);
  return (step: number, w: number, h: number, spin: Quaternion) => {
    const turn = Math.min(step, 1);
    const wide = Math.min(1, Math.max(0, step - 1));
    const growth = Math.expm1(wide * 4) / Math.expm1(4);
    const diagonal = Math.min(1.32, Math.atan2(h, w) * 1.18);
    const axis = new Vector3(-Math.sin(diagonal), Math.cos(diagonal), 0);
    const angle = (turn * turn * Math.PI) / 2;
    const rotation = facing
      .clone()
      .multiply(new Quaternion().setFromAxisAngle(axis, angle * 0.78))
      .slerp(above, wide)
      .multiply(new Quaternion().slerp(spin, Math.sin(angle)));
    const beyond = Math.max(0, step - 2);
    const centre = pivot
      .clone()
      .lerp(galacticCentre, growth)
      .multiplyScalar(Math.exp(-beyond * 4));
    const start = reach * (0.5 + Math.sin(angle)) + growth * 190000;
    const depth = beyond > 0 ? outerDepth(step * 90, start) : start;
    // Widen gently, so the entire observable sphere fits even in portrait.
    const extent = growth * 94000 + (depth - start) * 0.65;
    const eye = new Vector3(0, 0, depth).applyQuaternion(rotation).add(centre);
    const view = new Matrix4().makeRotationFromQuaternion(rotation).setPosition(eye).invert();
    const stereo = 1 - Math.sin(angle);
    return { view, stereo, growth, depth, extent };
  };
}

function bounds(spots: Spot[], sun: Spot, step: number) {
  const xs = spots.map((p) => p.x),
    ys = spots.map((p) => p.y);
  const include = Math.min(1, Math.max(0, (step - 0.08) * 4));
  function edge(v: number, expanded: number) {
    return v + (expanded - v) * include;
  }
  const left = edge(Math.min(...xs), Math.min(...xs, sun.x));
  const right = edge(Math.max(...xs), Math.max(...xs, sun.x));
  const top = edge(Math.min(...ys), Math.min(...ys, sun.y));
  const bottom = edge(Math.max(...ys), Math.max(...ys, sun.y));
  return { x: (left + right) / 2, y: (top + bottom) / 2, w: right - left, h: bottom - top };
}

export function figureProjection(figure: FigureInSpace, zenith: Triple) {
  const pose = frame(figure, zenith);
  const positions = figure.stars.map((s) => ({ hip: s.hip, v: new Vector3(...s.position) }));
  return (
    value: number,
    width: number,
    height: number,
    spin = new Quaternion(),
    motion?: { move: Move; box: DOMRect },
  ): FigureFrame => {
    const step = value / 90;
    const { view, stereo, growth, depth, extent } = pose(step, width, height, spin);
    function project(v: Vector3) {
      const p = v.clone().applyMatrix4(view);
      const d = Math.max(1e-8, -p.z + stereo * p.length());
      return { x: p.x / d, y: -p.y / d };
    }
    const stars = new Map(positions.map(({ hip, v }) => [hip, project(v)]));
    const sun = step === 0 ? { x: 0, y: 0 } : project(new Vector3());
    const core = project(galacticCentre);
    const box = bounds([...stars.values()], sun, step);
    const pad = Math.min(46, width / 6, height / 6);
    const local = Math.max(1e-7, box.w / (width - 2 * pad), box.h / (height - 2 * pad));
    // Widen the frame to include the disc while moving the aim point to the core.
    const size = extent / (depth * Math.max(1, Math.min(width, height)));
    const scale = 1 / (local + size);
    const weight = local * scale * (1 - growth);
    const offset = {
      x: width / 2 - box.x * scale * weight,
      y: height / 2 - box.y * scale * weight,
    };
    for (const p of [...stars.values(), sun, core]) {
      p.x = p.x * scale + offset.x;
      p.y = p.y * scale + offset.y;
    }
    const result = {
      view,
      stereo,
      scale,
      offset,
      sun,
      stars,
      core,
      grouped: value > GALAXY || (step > 1 && scale * Math.max(box.w, box.h) < 86),
      step,
      across: (width * depth) / scale,
    };
    if (motion) {
      motion.move(result, motion.box);
      function relocate(v: Vector3) {
        const p = v.clone().applyMatrix4(view);
        const d = -p.z + result.stereo * p.length();
        // Park landmarks behind the observer off screen, outside the hit area.
        if (d <= 1e-6) return { x: -100, y: -100 };
        return { x: offset.x + (result.scale * p.x) / d, y: offset.y - (result.scale * p.y) / d };
      }
      for (const { hip, v } of positions) stars.set(hip, relocate(v));
      result.sun = relocate(new Vector3());
      result.core = relocate(galacticCentre);
    }
    return result;
  };
}
