import { describe, expect, it } from 'vitest';

import { CANONICAL } from './impactModel';
import { readImpactRun } from './impactRun';
import { SMALL, writeRun } from './impactRun.fixture';
import { settledAt, settledPieces } from './impactSettled';

const HOUR = 3600;
const DAY = 24 * HOUR;
const END = 3 * HOUR;
const run = readImpactRun(writeRun(SMALL));

describe('what a simulated impact leaves in orbit', () => {
  it('is the pieces with an orbit to settle to, from where the run leaves them', () => {
    const pieces = settledPieces(run, 10);
    expect(pieces).toHaveLength(1);
    const [piece] = pieces;
    expect(piece).toMatchObject({ index: 2, r: 3.5, fate: 'moon' });
    expect(piece?.from).toBeCloseTo(4, 1.5);
  });

  it('is thinned evenly to the most asked for', () => {
    const many = readImpactRun(writeRun({ ...SMALL, settles: [1.5, 2, 3.5] }));
    const two = settledPieces(many, 2);
    expect(two.map(({ index }) => index)).toEqual([0, 1]);
    // Inside the Roche limit it never joins the Moon.
    expect(two.every(({ fate }) => fate !== 'moon')).toBe(true);
  });

  it('shears a clump out round Earth, dimmed while its pieces glow as one', () => {
    const count = 40;
    const crowded = Array.from({ length: count }, () => [4, 0, 0]).flat();
    const clump = readImpactRun(
      writeRun({
        ...SMALL,
        kinds: Array.from({ length: count }, () => 2),
        frames: SMALL.times.map(() => crowded),
        heats: SMALL.times.map(() => Array.from({ length: count }, () => 200)),
        settles: Array.from({ length: count }, () => 2.5),
      }),
    );
    const pieces = settledPieces(clump, 100);
    const placed = (seconds: number) =>
      pieces.map((piece) => settledAt(piece, seconds, 0, END, CANONICAL));
    const leftmost = (seconds: number): number =>
      Math.min(...placed(seconds).map((at) => at?.place[0] ?? 0));
    expect(leftmost(END)).toBeCloseTo(4, 1);
    expect(placed(END)[0]?.opacity).toBeCloseTo(6 / count);
    // Pieces on Earth's far side, each as bright as any other.
    expect(leftmost(4 * DAY)).toBeLessThan(-2);
    expect(placed(4 * DAY)[0]?.opacity).toBeCloseTo(1);
  });

  it('goes on from where it was, and settles to its round orbit within days', () => {
    const [piece] = settledPieces(run, 10);
    if (piece === undefined) throw new Error('nothing left');
    const start = settledAt(piece, END, 0, END, CANONICAL)?.place ?? [0, 0, 0];
    const last = Array.from(run.places.subarray(9 * 5 + 6, 9 * 5 + 9));
    start.forEach((x, axis) => {
      expect(x).toBeCloseTo(last[axis] ?? NaN, 1);
    });
    // One in the inner disc, not yet falling or swept up: the Moon has no hold on it.
    const inner = readImpactRun(writeRun({ ...SMALL, settles: [0, 0, 2.5] }));
    const [left] = settledPieces(inner, 10);
    if (left === undefined) throw new Error('nothing left');
    const [x, , z] = settledAt(left, 5 * DAY, 0, END, CANONICAL)?.place ?? [0, 0, 0];
    expect(Math.hypot(x, z)).toBeCloseTo(2.5, 1);
  });
});
