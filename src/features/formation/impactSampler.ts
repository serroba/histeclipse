/**
 * Where every particle of a simulated impact is, and how hot, at any moment between the run's
 * keyframes (`impactRun.ts`).
 *
 * A particle's path is a cubic through its neighbouring keyframes, in distance from the axis and
 * angle round it, so that an orbit stays round however far apart they are; near the axis, where
 * an angle says little, straight in x and z.
 *
 * Pure.
 */

import type { ImpactRun } from './impactRun';

/** Nearer the axis than this, Earth radii, a particle is moved in x and z, not round it. */
const NEAR_AXIS = 0.35;

/** The keyframe at or before `seconds`, so that there is one after it. */
export function keyframeAt(times: readonly number[], seconds: number): number {
  let low = 0;
  let high = times.length - 2;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if ((times[middle] ?? 0) <= seconds) low = middle;
    else high = middle - 1;
  }
  return low;
}

/**
 * The turn from one angle to the next, radians: taken forwards, the way everything goes round,
 * unless it is plainly a small step back.
 */
export function turnBetween(from: number, to: number): number {
  const whole = 2 * Math.PI;
  const turn = (((to - from) % whole) + whole) % whole;
  return turn > (4 / 3) * Math.PI ? turn - whole : turn;
}

export interface ImpactSampler {
  /** Write where each particle is at `seconds` into `places` (x, y, z) and how hot into `heats`. */
  at(seconds: number, places: Float32Array, heats: Float32Array): void;
}

/** Cubic coefficients kept for each particle: four each for three coordinates. */
const TERMS = 12;

/** The four keyframes a step's path is fitted through, and how its slopes weigh them. */
interface Step {
  readonly frames: readonly [number, number, number, number];
  /** How much the slope at each end leans on this step; the rest on the step beyond it. */
  readonly back: number;
  readonly on: number;
  /** This step's length over that of the step before it, and of the one after. */
  readonly overBack: number;
  readonly overOn: number;
}

/** The step from keyframe `k` to the next; at the run's ends its slope is the step's own. */
export function stepAt(times: readonly number[], k: number): Step {
  const before = Math.max(0, k - 1);
  const after = Math.min(times.length - 1, k + 2);
  const [t0 = 0, t1 = 0, t2 = 0, t3 = 0] = [before, k, k + 1, after].map((frame) => times[frame]);
  const first = before === k;
  const last = after === k + 1;
  return {
    frames: [before, k, k + 1, after],
    back: first ? 1 : (t1 - t0) / (t2 - t0),
    on: last ? 1 : (t3 - t2) / (t3 - t1),
    overBack: first ? 0 : (t2 - t1) / (t1 - t0),
    overOn: last ? 0 : (t2 - t1) / (t3 - t2),
  };
}

/** Write into `cubic` at `to` the path through four values, over the middle two. */
function fit(
  cubic: Float32Array,
  to: number,
  [p0, p1, p2, p3]: readonly [number, number, number, number],
  step: Step,
): void {
  const across = p2 - p1;
  const s1 = step.back * across + (1 - step.back) * (p1 - p0) * step.overBack;
  const s2 = step.on * across + (1 - step.on) * (p3 - p2) * step.overOn;
  cubic[to] = p1;
  cubic[to + 1] = s1;
  cubic[to + 2] = 3 * across - 2 * s1 - s2;
  cubic[to + 3] = s1 + s2 - 2 * across;
}

/** The angles round the axis of four places in turn, each on from the one before. */
function angles(
  x: readonly [number, number, number, number],
  z: readonly [number, number, number, number],
): [number, number, number, number] {
  const a0 = Math.atan2(-z[0], x[0]);
  const a1 = a0 + turnBetween(a0, Math.atan2(-z[1], x[1]));
  const a2 = a1 + turnBetween(a1, Math.atan2(-z[2], x[2]));
  return [a0, a1, a2, a2 + turnBetween(a2, Math.atan2(-z[3], x[3]))];
}

export function impactSampler(run: ImpactRun): ImpactSampler {
  const { count, times } = run;
  const cubic = new Float32Array(TERMS * count);
  // Whether each particle is moved round the axis in this step.
  const round = new Uint8Array(count);
  let ready = -1;

  function prepare(k: number): void {
    const step = stepAt(times, k);
    const P = run.places;
    const [f0, f1, f2, f3] = step.frames.map((frame) => 3 * frame * count) as [
      number,
      number,
      number,
      number,
    ];
    const four = (offset: number): [number, number, number, number] => [
      P[f0 + offset] ?? 0,
      P[f1 + offset] ?? 0,
      P[f2 + offset] ?? 0,
      P[f3 + offset] ?? 0,
    ];
    for (let index = 0; index < count; index += 1) {
      const x = four(3 * index);
      const z = four(3 * index + 2);
      const far: [number, number, number, number] = [
        Math.hypot(x[0], z[0]),
        Math.hypot(x[1], z[1]),
        Math.hypot(x[2], z[2]),
        Math.hypot(x[3], z[3]),
      ];
      const orbits = Math.min(far[0], far[1], far[2], far[3]) > NEAR_AXIS;
      round[index] = orbits ? 1 : 0;
      const to = TERMS * index;
      fit(cubic, to, orbits ? far : x, step);
      fit(cubic, to + 4, four(3 * index + 1), step);
      fit(cubic, to + 8, orbits ? angles(x, z) : z, step);
    }
    ready = k;
  }

  return {
    at(seconds, places, heats) {
      const k = keyframeAt(times, seconds);
      if (k !== ready) prepare(k);
      const from = times[k] ?? 0;
      const to = times[k + 1] ?? 1;
      const s = Math.min(1, Math.max(0, (seconds - from) / (to - from)));
      const value = (o: number): number =>
        (cubic[o] ?? 0) +
        s * ((cubic[o + 1] ?? 0) + s * ((cubic[o + 2] ?? 0) + s * (cubic[o + 3] ?? 0)));
      for (let index = 0; index < count; index += 1) {
        const first = value(TERMS * index);
        const second = value(TERMS * index + 8);
        const orbits = round[index] === 1;
        places[3 * index] = orbits ? first * Math.cos(second) : first;
        places[3 * index + 1] = value(TERMS * index + 4);
        places[3 * index + 2] = orbits ? -first * Math.sin(second) : second;
        const cool = run.heats[k * count + index] ?? 0;
        heats[index] = cool + ((run.heats[(k + 1) * count + index] ?? 0) - cool) * s;
      }
    },
  };
}
