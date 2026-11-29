/**
 * How the comets are drawn (#1329): the tail each is given, a pointer away from the Sun whose
 * length is a rough guide, not a measure, and what each is known for.
 */

/**
 * A comet's tail as drawn, AU, at `rAu` from the Sun: none beyond 3 AU, where the ices barely
 * stir; inside, longer as the square of its nearness, to 0.6 AU at most. Real tails vary more,
 * comet to comet, than this can say: from a few million kilometres to hundreds.
 */
export function tailAu(rAu: number): number {
  if (rAu >= 3) return 0;
  return Math.min(0.6, 0.25 / (rAu * rAu));
}
