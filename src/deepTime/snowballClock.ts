/**
 * The snowball clock (#1548): a glaciation lasting millions of years that began and ended in
 * thousands. Its slider runs in parts, each its own span of time, counted from when the ice began
 * to spread:
 * - the time before it, 100,000 years, a unit;
 * - the ice spreading, 10,000 years, two units;
 * - the long freeze, all but the last 10,000 years of it, three units, steadily;
 * - the freeze's last 10,000 years, a unit;
 * - the melt, its first 5,000 years, two units;
 * - the 95,000 years after, as the meltwater and the deep sea mix, a unit and a half;
 * - then by tenfolds to 10 million years after the melt, two units.
 * So the spreading and the melt, thousands of years each, take as long to play as the millions of
 * years between them: the hint under the slider says its steps are not alike.
 *
 * Pure.
 */

import type { ClockScale } from './clockScale';
import type { Pace } from './playSpeed';
import { durationText } from './strikeClock';

const YEAR = 365.25 * 86_400;
const KYR = 1000 * YEAR;
const MYR = 1000 * KYR;

/** How long before the ice began the clock starts. */
const BEFORE = 100 * KYR;
/** The ice spreading, drawn over this long (an assumption, said under the clock). */
export const SPREAD = 10 * KYR;
/** The freeze's end played closer. */
const LAST = 10 * KYR;
/** The melt played closest. */
export const MELT = 5 * KYR;
/** After the melt, while the meltwater and the deep sea mix (Yang et al. 2017: 10⁴–10⁵ years). */
const MIXING = 100 * KYR;
/** The clock's end, after the melt. */
const AFTER = 10 * MYR;

/** Slider units a second at each pace: the whole in about a minute, 20 s or 7 s. */
const UNITS_PER_SECOND: Readonly<Record<Pace, number>> = { slow: 0.2, normal: 0.6, fast: 1.8 };

/** A span of the slider: seconds since the ice began, from and to, over how many units. */
interface Part {
  readonly from: number;
  readonly to: number;
  readonly units: number;
  /** By tenfolds of time since `from` rather than steadily. */
  readonly log?: true;
}

function parts(lasted: number): readonly Part[] {
  return [
    { from: -BEFORE, to: 0, units: 1 },
    { from: 0, to: SPREAD, units: 2 },
    { from: SPREAD, to: lasted - LAST, units: 3 },
    { from: lasted - LAST, to: lasted, units: 1 },
    { from: lasted, to: lasted + MELT, units: 2 },
    { from: lasted + MELT, to: lasted + MIXING, units: 1.5 },
    { from: lasted + MIXING, to: lasted + AFTER, units: 2, log: true },
  ];
}

/** Where in `part` `seconds` is, 0 to 1. */
function share(part: Part, seconds: number): number {
  if (part.log === true)
    return Math.log10(seconds - part.from + 1) / Math.log10(part.to - part.from + 1);
  return (seconds - part.from) / (part.to - part.from);
}

/** `share` of the way through `part`, in seconds since the ice began. */
function secondsIn(part: Part, at: number): number {
  if (part.log === true) return part.from + ((part.to - part.from + 1) ** at - 1);
  return part.from + at * (part.to - part.from);
}

/** What the clock says: before, as the ice spreads, through the freeze, the melt, after. */
function text(seconds: number, lasted: number): string {
  if (seconds < 0) return `${durationText(seconds)} before the ice spread`;
  if (seconds < 500 * YEAR) return 'The ice begins to spread';
  if (seconds < lasted) return `${durationText(seconds)} after the ice spread`;
  if (seconds < lasted + 500 * YEAR) return 'The ice begins to melt';
  return `${durationText(seconds - lasted)} after the melt began`;
}

/** The clock of a glaciation lasting `lasted` seconds from the ice spreading to its melt. */
export function snowballScale(lasted: number): ClockScale {
  const spans = parts(lasted);
  const starts = spans.map((_, index) =>
    spans.slice(0, index).reduce((sum, part) => sum + part.units, 0),
  );
  const end = spans.reduce((sum, part) => sum + part.units, 0);
  const secondsAt = (position: number): number => {
    const at = Math.min(end, Math.max(0, position));
    const index = starts.findLastIndex((start) => start <= at);
    const part = spans[index] ?? spans[0];
    const start = starts[index] ?? 0;
    if (part === undefined) return 0;
    return secondsIn(part, Math.min(1, (at - start) / part.units));
  };
  const positionAt = (seconds: number): number => {
    const index = spans.findIndex((part) => seconds < part.to);
    if (index === -1) return end;
    const part = spans[index];
    const start = starts[index];
    if (part === undefined || start === undefined) return end;
    return start + part.units * Math.max(0, share(part, seconds));
  };
  return {
    end,
    secondsAt,
    positionAt,
    advance: (pace, seconds) => UNITS_PER_SECOND[pace] * seconds,
    step: 0.1,
    marks: [
      [0, 'Ice spreads'],
      [lasted, 'Melt'],
      [lasted + AFTER, '10 Myr on'],
    ],
    text: (seconds) => text(seconds, lasted),
    label: `Time since the ice began to spread, ${durationText(lasted)} to its melt: the spreading and the melt drawn out`,
    hint: 'Its steps are not alike: the thousands of years the ice took to spread and to melt play as long as the millions of years between; after the melt, each step is ten times longer.',
  };
}

/** Seconds in a million years, for a glaciation's length from its dates. */
export function lastedSeconds(began: number, ended: number): number {
  return (began - ended) * MYR;
}
