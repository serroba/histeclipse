import { describe, expect, it } from 'vitest';

import { readImpactRun } from './impactRun';
import { SMALL, writeRun } from './impactRun.fixture';
import { impactSampler, keyframeAt, stepAt, turnBetween } from './impactSampler';

const HOUR = 3600;
const run = readImpactRun(writeRun(SMALL));

/** Every particle's place and heat at `seconds`. */
function at(seconds: number) {
  const places = new Float32Array(3 * run.count);
  const heats = new Float32Array(run.count);
  impactSampler(run).at(seconds, places, heats);
  return { places, heats };
}

describe('a simulated impact between its keyframes', () => {
  it('passes through each keyframe', () => {
    run.times.forEach((seconds, frame) => {
      at(seconds).places.forEach((x, k) => {
        expect(x).toBeCloseTo(run.places[9 * frame + k] ?? NaN, 4);
      });
    });
  });

  it('keeps an orbit round between them, turning evenly the way Earth turns', () => {
    for (const hours of [-1.5, -0.25, 0.5, 1.75, 2.9]) {
      const [x = 0, , z = 0] = at(hours * HOUR).places.subarray(6, 9);
      expect(Math.hypot(x, z)).toBeCloseTo(4, 1.5);
      const angle = ((hours + 2) * Math.PI) / 3;
      expect(x).toBeCloseTo(4 * Math.cos(angle), 1);
      expect(z).toBeCloseTo(-4 * Math.sin(angle), 1);
    }
  });

  it('moves what is near the axis straight, and warms evenly', () => {
    const { places, heats } = at(0.5 * HOUR);
    expect(places[1]).toBeCloseTo(1, 2);
    expect(places[3]).toBeCloseTo(5, 1.5);
    expect(heats[1]).toBeCloseTo(125 / 255);
  });

  it('holds still past either end', () => {
    expect(at(-9 * HOUR).places).toEqual(at(-2 * HOUR).places);
    expect(at(9 * HOUR).places).toEqual(at(3 * HOUR).places);
  });

  it('finds the keyframe before a moment, one always after it', () => {
    expect(keyframeAt(run.times, -9 * HOUR)).toBe(0);
    expect(keyframeAt(run.times, 0)).toBe(2);
    expect(keyframeAt(run.times, 0.5 * HOUR)).toBe(2);
    expect(keyframeAt(run.times, 9 * HOUR)).toBe(4);
  });

  it('takes a turn forwards, unless it is plainly a small step back', () => {
    expect(turnBetween(3, -3)).toBeCloseTo(2 * Math.PI - 6);
    expect(turnBetween(0, 3.5)).toBeCloseTo(3.5);
    expect(turnBetween(0.2, 0)).toBeCloseTo(-0.2);
  });

  it('leans a slope on the nearer keyframe, where they are uneven', () => {
    const step = stepAt([0, 1, 4, 5], 1);
    expect(step.frames).toEqual([0, 1, 2, 3]);
    expect(step.back).toBeCloseTo(1 / 4);
    expect(step.overBack).toBe(3);
    // At the run's ends, the step's own slope.
    expect(stepAt([0, 1, 4, 5], 0)).toMatchObject({ back: 1, overBack: 0 });
    expect(stepAt([0, 1, 4, 5], 2)).toMatchObject({ on: 1, overOn: 0 });
  });
});
