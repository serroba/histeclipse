/**
 * The formation clock (#1218): Earth and the Moon forming, as the aeons begin. Its slider runs in
 * three parts:
 * - log time since the Solar System's first solids, a unit each tenfold, from 10,000 years to
 *   the giant impact;
 * - Theia coming in, the last two hours before it, a unit, played slower, as the first day and
 *   a half after it is (`SLOWER`);
 * - log time since the impact, a unit each tenfold, from an hour to a hundred million years:
 *   the Moon gathering and drawing away, then Earth cooling and getting its oceans (#1731);
 * - then even time to the end of the Hadean, over `LATE_UNITS`: its last few hundred million
 *   years, the zircons, the impacts that boiled the ocean and the oldest rocks, would otherwise
 *   pass in a fifth of a unit, a moment of play (#1732).
 *
 * When the impact struck is argued, so the clock is made for the date the reader has chosen.
 * Like the other clocks, it counts seconds since its event, the impact; deep time's moment at
 * each is `formationMa`.
 *
 * Pure.
 */

import type { ClockScale } from './clockScale';
import type { Pace } from './playSpeed';
import { durationText } from './strikeClock';

const HOUR = 3600;
const YEAR = 365.25 * 86_400;
const MYR = 1e6 * YEAR;

/** The Solar System's first solids, Ma: 4,567.30 ± 0.16 (Connelly et al. 2012). */
export const FIRST_SOLIDS_MA = 4567.3;
/** Where the clock starts, after the first solids: 10,000 years. */
const FIRST = 1e4 * YEAR;
/** Theia coming in: how long before the impact the approach starts (#180). */
export const APPROACH = 2 * HOUR;
/**
 * How much slower it plays through the impact, until each moment, seconds after it: Theia coming
 * in, the hours of the strike itself, slowest, for the eye to follow it, then the debris settling.
 * Played fast, never under half pace (`FAST_LEAST`): whoever asks for that wants to get past it.
 */
const SLOWER: readonly (readonly [number, number])[] = [
  [-600, 0.35],
  [6 * HOUR, 0.1],
  [1.5 * 86_400, 0.2],
];
const FAST_LEAST = 0.5;
/** The end of the Hadean, Ma, as the site's chart has it (ICS), where the clock ends (#1731). */
export const HADEAN_END_MA = 4031;

/** The clock's end, seconds after an impact at `impactMa`: the end of the Hadean. */
export function after(impactMa: number): number {
  return (impactMa - HADEAN_END_MA) * MYR;
}

/** Where the clock turns from tenfolds to even time, seconds after the impact: 100 Myr. */
const LOG_UNTIL = 100 * MYR;
/** How many slider units the even time after that takes, to the Hadean's end. */
const LATE_UNITS = 2;

/** Slider units a second at each pace, where it is not slowed: a stretch of ten in 40, 13 or 5 s. */
const UNITS_PER_SECOND: Readonly<Record<Pace, number>> = { slow: 0.25, normal: 0.75, fast: 2 };

/** Seconds since the impact at `ma`, an impact at `impactMa`. */
export function formationSeconds(impactMa: number, ma: number): number {
  return (impactMa - ma) * MYR;
}

/** Deep time's moment, Ma, `seconds` after an impact at `impactMa`. */
export function formationMa(impactMa: number, seconds: number): number {
  return impactMa - seconds / MYR;
}

function text(seconds: number, sinceSolids: number): string {
  if (seconds < -APPROACH) return `${durationText(sinceSolids)} after the first solids`;
  if (Math.abs(seconds) < 1) return 'The impact';
  return seconds < 0
    ? `${durationText(seconds)} before the impact`
    : `${durationText(seconds)} after the impact`;
}

/** The formation clock for an impact at `impactMa`. */
export function formationScale(impactMa: number): ClockScale {
  // From the first solids to the impact.
  const before = (FIRST_SOLIDS_MA - impactMa) * MYR;
  // Where the approach begins and where the impact is, on the slider.
  const approachAt = Math.log10((before - APPROACH) / FIRST);
  const impactAt = approachAt + 1;
  const logEnd = impactAt + Math.log10(LOG_UNTIL / HOUR + 1);
  const end = logEnd + LATE_UNITS;
  const late = after(impactMa) - LOG_UNTIL;
  const secondsAt = (position: number): number => {
    const at = Math.min(end, Math.max(0, position));
    if (at < approachAt) return FIRST * 10 ** at - before;
    if (at < impactAt) return -APPROACH * (impactAt - at);
    if (at > logEnd) return LOG_UNTIL + ((at - logEnd) / LATE_UNITS) * late;
    return HOUR * (10 ** (at - impactAt) - 1);
  };
  const positionAt = (seconds: number): number => {
    if (seconds > LOG_UNTIL)
      return Math.min(end, logEnd + ((seconds - LOG_UNTIL) / late) * LATE_UNITS);
    if (seconds > 0) return impactAt + Math.log10(seconds / HOUR + 1);
    if (seconds >= -APPROACH) return impactAt + seconds / APPROACH;
    // Before the clock's start, even before the first solids (deep time begins at 4,568 Ma): 0.
    const since = seconds + before;
    return since <= FIRST ? 0 : Math.log10(since / FIRST);
  };
  const slower = SLOWER.map(([until, share]) => [positionAt(until), share] as const);
  return {
    end,
    secondsAt,
    positionAt,
    advance(pace, seconds, position) {
      const slow =
        position < approachAt ? 1 : (slower.find(([until]) => position < until)?.[1] ?? 1);
      const share = pace === 'fast' ? Math.max(FAST_LEAST, slow) : slow;
      return UNITS_PER_SECOND[pace] * share * seconds;
    },
    // A tenth of a tenfold.
    step: 0.1,
    marks: [
      [secondsAt(0), 'First solids'],
      [0, 'Impact'],
      [1000 * YEAR, '1,000 years'],
      [after(impactMa), 'Hadean ends'],
    ],
    text: (seconds) => text(seconds, seconds + before),
    label: 'Time since the first solids, then since the giant impact: tenfolds, then even steps',
    hint: 'Each step is ten times longer than the one before: up to the impact counted from the first solids, then from the impact, hours to a hundred million years. From there on to the Hadean’s end, the steps are even.',
  };
}
