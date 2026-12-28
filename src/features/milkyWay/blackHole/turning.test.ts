import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import file from '../../../../public/data/black-holes.json' with { type: 'json' };
import { BlackHolesSchema } from '../../../data/blackHoles';
import { holeSpace } from './space';
import {
  clockSpeed,
  DEEPEST,
  lapSeconds,
  realTimeAt,
  RINGS,
  RINGS_EACH,
  ringTurns,
} from './turning';
import { ACROSS, besideView, nearestView, orbitView, streamView } from './views';

const { holes } = v.parse(BlackHolesSchema, file);
const spaceOf = (key: string) => {
  const hole = holes.find((each) => each.key === key);
  if (hole === undefined) throw new Error(key);
  return holeSpace(hole);
};
const space = spaceOf('v616-mon');
const { orbit, stream, disc } = space;
if (!orbit || !stream || !disc) throw new Error('no disc');

const LIGHT_KM_S = 299_792.458;
const EDGE = Math.tan(ACROSS / 2);
const DAY = 86_400;

describe('the disc’s turning', () => {
  it('takes the time the black hole’s own size gives, down to the inner edge', () => {
    // A lap at r horizon radii takes 2π√(2r³) times what light needs to cross one.
    for (const r of [disc.inner, 30, 900, disc.outer]) {
      const lap = (2 * Math.PI * Math.sqrt(2 * r ** 3) * space.horizonKm) / LIGHT_KM_S;
      expect(lapSeconds(space, r) / lap).toBeCloseTo(1, 1);
    }
    expect(1 / lapSeconds(space, disc.inner)).toBeCloseTo(373, 0);
    expect(lapSeconds(spaceOf('gaia-bh1'), 10)).toBe(Infinity);
  });

  it('covers the disc from its inner edge to past its rim', () => {
    expect(Math.log(disc.outer / disc.inner)).toBeLessThan(DEEPEST);
    expect((RINGS - 1) / RINGS_EACH - DEEPEST).toBeGreaterThan(Math.log(1.1));
  });

  it('brings each ring back where it was after one lap, however many it has made', () => {
    const turn = (seconds: number) => (seconds / (orbit.periodDays * DAY)) * 2 * Math.PI;
    for (const k of [40, 600, 1300]) {
      const lap = lapSeconds(space, disc.outer * Math.exp(k / RINGS_EACH - DEEPEST));
      const at = (seconds: number) => {
        const [c = 0, s = 0] = ringTurns(
          stream.pace,
          turn(seconds),
          new Float32Array(4 * RINGS),
        ).slice(4 * k);
        // Against the sky, not the turning pair.
        return turn(seconds) - Math.atan2(s, c);
      };
      const start = 5000 * lap;
      expect(Math.cos(at(start + lap) - at(start))).toBeCloseTo(1, 4);
      expect(Math.cos(at(start + lap / 2) - at(start))).toBeCloseTo(-1, 4);
      expect(Math.sin(at(start + lap / 4) - at(start))).toBeCloseTo(1, 4);
    }
  });
});

describe('the clock that slows with the zoom', () => {
  it('shows an orbit in half a minute from outside', () => {
    for (const view of [streamView(space), orbitView(space)]) {
      expect(clockSpeed(space, view?.away ?? 0)).toBeCloseTo((orbit.periodDays * DAY) / 30, 6);
    }
  });

  it('keeps the gas at the edge of the view going round in about 13 seconds', () => {
    for (const km of [780_000, 87_000, 3200, 550]) {
      const edge = km / 2 / space.horizonKm;
      expect(lapSeconds(space, edge) / clockSpeed(space, edge / EDGE)).toBeCloseTo(13, 6);
    }
  });

  it('follows both streams from the same scale down to the inner disc', () => {
    const faster = spaceOf('xte-j1118');
    expect(clockSpeed(faster, streamView(faster)?.away ?? 0)).toBeCloseTo(490, -1);
    const lapAt = (system: typeof space, km: number) => lapSeconds(system, km / system.horizonKm);
    for (const km of [400_000, 100_000, 3200, 550]) {
      // The heavier hole gives a shorter lap at the same physical radius.
      expect(lapAt(faster, km)).toBeLessThan(lapAt(space, km));
      expect(lapAt(faster, km) / lapAt(faster, km / 4)).toBeCloseTo(8, 5);
      expect(lapAt(faster, km) / clockSpeed(faster, km / faster.horizonKm / EDGE)).toBeCloseTo(
        13,
        5,
      );
    }
    expect(clockSpeed(faster, realTimeAt(faster))).toBe(1);
    expect(1 / lapSeconds(faster, disc.inner)).toBeCloseTo(291, 0);
  });

  it('is real time at about 30,000 km, and slow beside the hole', () => {
    expect(clockSpeed(space, 30_000 / 2 / space.horizonKm / EDGE)).toBe(1);
    const there = realTimeAt(space);
    expect(lapSeconds(space, there * EDGE)).toBeCloseTo(13, 6);
    expect(clockSpeed(space, there)).toBe(1);
    expect(1 / clockSpeed(space, besideView(space).away)).toBeGreaterThan(300);
  });

  it('never speeds up on the way in, and does not stop', () => {
    const { nearest, farthest } = nearestView(space);
    let last = Infinity;
    for (let away = farthest; away >= nearest; away /= 1.05) {
      const speed = clockSpeed(space, away);
      expect(speed).toBeLessThanOrEqual(last);
      expect(speed).toBeGreaterThan(0);
      last = speed;
    }
  });
});
