/** Small sums the giant impact's drawings share: a repeatable scatter, and easing over time. */

/** A number from 0 to 1 for `index` and `salt`, the same each time. */
export function hash(index: number, salt: number): number {
  let h = Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(salt + 7, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4_294_967_296;
}

/** How far `t` is from `from` to `to`, on log time, 0 to 1. */
export function logShare(t: number, from: number, to: number): number {
  if (t <= from) return 0;
  if (t >= to) return 1;
  return Math.log(t / from) / Math.log(to / from);
}

/** From 0 to 1, gently at both ends. */
export const smooth = (s: number): number => s * s * (3 - 2 * s);
