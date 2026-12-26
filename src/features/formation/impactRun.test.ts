import { describe, expect, it } from 'vitest';

import { KIND, readImpactRun, runShare } from './impactRun';
import { SMALL, writeRun } from './impactRun.fixture';

const HOUR = 3600;

describe('a simulated impact’s file, read', () => {
  const run = readImpactRun(writeRun(SMALL));

  it('gives each particle’s place at each keyframe, to a few thousandths of an Earth radius', () => {
    expect(run.count).toBe(3);
    expect(run.times).toEqual(SMALL.times);
    SMALL.frames.flat().forEach((x, k) => {
      expect(run.places[k]).toBeCloseTo(x, 1.5);
    });
  });

  it('gives heats, sizes, whose each particle was, and where its orbit settles', () => {
    expect(run.heats[3 * 5 + 1]).toBeCloseTo(250 / 255);
    expect(run.heats[2]).toBe(1);
    // Earth's surface, thinned, is drawn bigger than what is flung out.
    expect(run.sizes[0]).toBeCloseTo(0.06);
    expect(run.sizes[1]).toBeCloseTo(0.04);
    expect(Array.from(run.kinds, (kind) => kind & KIND.theia)).toEqual([0, 2, 2]);
    expect(run.settles[2]).toBe(3.5);
  });

  it('refuses a file cut short, or one that is not an impact', () => {
    expect(() => readImpactRun(writeRun(SMALL).slice(0, -8))).toThrow('cut short');
    expect(() => readImpactRun(writeRun({ ...SMALL, times: [0, 1] }))).toThrow();
  });

  it('is seen whole from Theia coming in, then gives way at its end', () => {
    expect(runShare(run, -3 * HOUR)).toBe(0);
    expect(runShare(run, -2 * HOUR)).toBe(1);
    expect(runShare(run, 2 * HOUR)).toBe(1);
    const half = runShare(run, 2.55 * HOUR);
    expect(half).toBeCloseTo(0.5);
    expect(runShare(run, 3 * HOUR)).toBe(0);
  });
});
