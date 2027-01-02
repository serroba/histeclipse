import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import file from '../../../../public/data/black-holes.json' with { type: 'json' };
import { BlackHolesSchema } from '../../../data/blackHoles';
import { holeBody } from './parts';
import { holeSpace } from './space';
import { clockSpeed, DEEPEST, lapSeconds, realTimeAt } from './turning';
import { besideView, streamView } from './views';
import { direction, pathOf } from './wind';
import { windLight } from './windLight';

const hole = v.parse(BlackHolesSchema, file).holes.find(({ key }) => key === 'cygnus-x1');
if (!hole) throw new Error('missing Cygnus X-1');
const space = holeSpace(hole);
const { orbit, wind, disc } = space;
const follow = streamView(space);
if (!wind || !orbit || !disc || !follow) throw new Error('missing wind');
const seconds = orbit.periodDays * 86400;

describe('the wind of Cygnus X-1', () => {
  it('launches gas from the fitted supergiant in the units of the pair', () => {
    expect(space.stream).toBeNull();
    expect(wind.fraction).toBeCloseTo(41 / 62.2);
    const separation = orbit.a * space.horizonKm;
    expect(separation / 1e6).toBeCloseTo(36.6, 0);
    expect((wind.radius * separation) / 695700).toBeCloseTo(22.3, 1);
    expect((wind.terminal * separation * 2 * Math.PI) / seconds).toBeCloseTo(1200);
    expect(wind.rim * orbit.a).toBeCloseTo(disc.outer);
    expect(wind.radius + wind.rim).toBeLessThan(1);
  });

  it('needs the radius and the circular orbit used to integrate the flow', () => {
    expect(holeSpace({ ...hole, star: { suns: { best: 41 } } }).wind).toBeNull();
    expect(holeSpace({ ...hole, orbit: { eccentricity: 0.4 } }).wind).toBeNull();
  });

  it('blows across the surface and adds paths only on the facing side when focused', () => {
    const outward = Array.from({ length: 16 }, (_, i) => direction(i, 16, false));
    const focused = Array.from({ length: 16 }, (_, i) => direction(i, 16, true));
    expect(outward.some(([x]) => x > 0.9)).toBe(true);
    expect(focused.every(([x]) => x < -0.85)).toBe(true);
    for (const vector of [...outward, ...focused]) {
      expect(Math.hypot(...vector)).toBeCloseTo(1);
      const [first, second] = pathOf(wind, vector);
      if (!first || !second) throw new Error('missing launch');
      expect(Math.hypot(first.at[0] - 1, first.at[1], first.at[2])).toBeCloseTo(wind.radius);
      expect(Math.hypot(second.at[0] - 1, second.at[1], second.at[2])).toBeGreaterThan(wind.radius);
    }
  });

  it('bends paths towards the disc and lets others fly away', () => {
    const towards = pathOf(wind, [-1, 0, 0]);
    const away = pathOf(wind, [1, 0, 0]);
    const near = towards.at(-1),
      far = away.at(-1);
    if (!near || !far) throw new Error('missing path');
    expect(near.at[1]).toBeGreaterThan(0);
    expect(Math.hypot(...near.at)).toBeLessThanOrEqual(wind.rim);
    expect(far.at[0]).toBeGreaterThan(2);
    expect(near.time).toBeLessThan(far.time);
    expect(towards.every((parcel, k) => !k || parcel.time > (towards[k - 1]?.time ?? 0))).toBe(
      true,
    );
  });

  it('fades the distant blue wind while keeping the approach to the disc visible', () => {
    const light = windLight(wind);
    const positions = light.mesh.geometry.getAttribute('position');
    const trails = light.mesh.geometry.getAttribute('trail');
    let distant = 0;
    let approach = 0;
    for (let i = 0; i < positions.count; i++) {
      if (trails.getW(i) < 0) continue; // Leave the optional amber paths off.
      const x = positions.getX(i),
        y = positions.getY(i),
        z = positions.getZ(i);
      const brightness = trails.getY(i);
      if (Math.hypot(x - 1, y, z) > 3 * wind.radius) distant = Math.max(distant, brightness);
      if (Math.hypot(x, y, z) < 1.5 * wind.rim) approach = Math.max(approach, brightness);
    }
    light.dispose();
    expect(distant).toBeGreaterThan(0);
    expect(distant).toBeLessThan(0.12);
    expect(approach).toBeGreaterThan(0.8);
  });

  it('tracks the 5.6-day orbit and slows through the disc to the shadow', () => {
    expect(seconds).toBeCloseTo(5.6 * 86400);
    expect(seconds / clockSpeed(space, follow.away)).toBeCloseTo(30);
    expect(clockSpeed(space, realTimeAt(space))).toBe(1);
    expect(clockSpeed(space, besideView(space).away)).toBeLessThan(1);
    expect(Math.log(disc.outer / disc.inner)).toBeLessThan(DEEPEST);
    expect(lapSeconds(space, disc.outer) * wind.pace).toBeCloseTo(seconds);
  });

  it('keeps the observations, disputed focus and limits of the model visible', () => {
    const { parts } = holeBody(space);
    const seen = parts.find((part) => part.grade === 'seen' && part.of === 'the stellar wind');
    expect(seen?.sources).toEqual(['brigitte2025CygX1', 'ramachandran2025CygX1']);
    expect(seen?.note).toContain('no sign');
    expect(parts.find((part) => part.of === 'the gas')?.grade).toBe('modelled');
    expect(parts.find((part) => part.of === 'the wind and disc')?.grade).toBe('imagined');
    const words = parts.map((part) => part.note).join(' ');
    expect(words).toContain('spin fast');
    expect(words).not.toContain('hot spot');
  });
});
