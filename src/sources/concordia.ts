/**
 * Uranium–lead's two clocks in one crystal (#1489): uranium-238 decays to lead-206 and
 * uranium-235 to lead-207, each at its own rate. A crystal that kept all its lead reads the same
 * age on both, and plots on the curve of such points, the concordia. One that lost lead since
 * reads younger on both, and moves off the curve, straight towards where it started (no lead);
 * the line it moves along still crosses the curve at its true age, and the ratio of its two leads
 * still gives that age. The half-lives are Jaffey et al. 1971's.
 */

/** Half of each uranium is gone in this many years (Jaffey et al. 1971). */
export const HALF_LIFE = { u238: 4.4683e9, u235: 7.0381e8 } as const;

const LAMBDA_238 = Math.LN2 / HALF_LIFE.u238;
const LAMBDA_235 = Math.LN2 / HALF_LIFE.u235;

/** A crystal's lead to uranium: lead-207 per uranium-235, lead-206 per uranium-238. */
export interface Ratios {
  readonly pb207u235: number;
  readonly pb206u238: number;
}

/** The point on the concordia of a crystal `years` old that kept all its lead. */
export function concordia(years: number): Ratios {
  return { pb207u235: Math.expm1(LAMBDA_235 * years), pb206u238: Math.expm1(LAMBDA_238 * years) };
}

/** A crystal `years` old that has just lost `lost` (0 to 1) of its lead: both ratios shrink alike. */
export function afterLeadLoss(years: number, lost: number): Ratios {
  const { pb207u235, pb206u238 } = concordia(years);
  const kept = 1 - lost;
  return { pb207u235: pb207u235 * kept, pb206u238: pb206u238 * kept };
}

/** The age each clock reads on its own, years. */
export function clockAges({ pb207u235, pb206u238 }: Ratios): {
  readonly u235: number;
  readonly u238: number;
} {
  return { u235: Math.log1p(pb207u235) / LAMBDA_235, u238: Math.log1p(pb206u238) / LAMBDA_238 };
}

/**
 * Lead-207 per lead-206 in a crystal `years` old, up to today's uranium-238 per uranium-235,
 * which is the same for both sides of the comparison below and so cancels: lead lost alike leaves
 * it as it was.
 */
function leadRatio(years: number): number {
  return Math.expm1(LAMBDA_235 * years) / Math.expm1(LAMBDA_238 * years);
}

/** The age the two leads' ratio gives, years, found by halving the interval (it rises with age). */
export function leadLeadAge({ pb207u235, pb206u238 }: Ratios): number {
  const target = pb207u235 / pb206u238;
  let young = 1;
  let old = 1e10;
  for (let step = 0; step < 80; step += 1) {
    const mid = (young + old) / 2;
    if (leadRatio(mid) < target) young = mid;
    else old = mid;
  }
  return (young + old) / 2;
}
