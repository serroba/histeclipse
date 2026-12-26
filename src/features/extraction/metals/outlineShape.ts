/**
 * A square's mines (#2078) as the graphics card draws them, and how full each is by a year.
 *
 * Pure.
 */

import type { MineSquare, OutlinedMine } from '../../../data/mineOutlines';
import { groundShape, type GroundShape } from '../../../globe/groundShapes';
import { total } from '../places/dated';
import { greenAgain } from './landCleared';

/** The mine each corner is `of` is told by its place in the square's list. */
export const squareShape = ({ mines, perDegree }: MineSquare): GroundShape =>
  groundShape(
    mines.map(([, , , , rings], of) => ({ of, rings })),
    perDegree,
  );

/** What tells a mine seen green again from the rest, whose fullness is 1 at most. */
export const GREEN = 2;

/**
 * How full a mine is once `over` of the steps are: the part of its land cleared by then, 0 where
 * none was. At the last step, a mine most of whose land has no known year is that part of it,
 * below nought: the drawing gives it the other colour, as the lights have from afar. And one with
 * half or more of its cleared land seen green again is as full as it was, and `GREEN` more.
 */
export function fullness([, undated, cleared, regrown]: OutlinedMine, over: number): number {
  const seen = total(cleared.slice(0, over));
  const all = undated + total(cleared);
  if (over === cleared.length && undated > seen) return -undated / all;
  const full = seen / Math.max(all, 1);
  return greenAgain(seen, total(regrown.slice(0, over))) ? GREEN + full : full;
}
