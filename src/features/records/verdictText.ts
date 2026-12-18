/** How a checked observation reads: what the tablet says, what the sky shows, and when. */

import { calendarDate, julianDayNumber } from '../../time/julianDay';
import { formatYear, astronomicalYear } from '../../time/year';
import {
  type Observation,
  type Verdict,
  NEAR_CUBITS,
  POSITION_TOLERANCE_CUBITS,
  timingTolerance,
} from './check';
import { type Body, FINGERS_PER_CUBIT } from '../../tablets/tabletSky';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const RD_TO_JD = 1_721_424.5;

/** "1 cubit 4 fingers", "⅔ cubit" style, from cubits: whole cubits and the fingers left over. */
export function cubitsText(cubits: number): string {
  const fingers = Math.round(Math.abs(cubits) * FINGERS_PER_CUBIT);
  const whole = Math.floor(fingers / FINGERS_PER_CUBIT);
  const left = fingers % FINGERS_PER_CUBIT;
  const parts = [
    whole === 0 ? null : `${String(whole)} cubit${whole === 1 ? '' : 's'}`,
    left === 0 ? null : `${String(left)} finger${left === 1 ? '' : 's'}`,
  ].filter((part) => part !== null);
  return parts.length === 0 ? '0 fingers' : parts.join(' ');
}

/** "8 Jun 568 BCE": a civil date (fixed day), Julian calendar. */
export function civilDateText(fixedDay: number): string {
  const date = calendarDate(julianDayNumber(fixedDay + RD_TO_JD + 0.5), 'julian');
  return `${String(Math.floor(date.day))} ${MONTHS[date.month - 1] ?? ''} ${formatYear(astronomicalYear(date.year))}`;
}

/** What the computed sky gives, in the record's own terms. */
export function computedText(verdict: Verdict): string {
  const { observation, computed } = verdict;
  if (observation.kind === 'leap') {
    return verdict.fits
      ? `the year before had ${observation.previousLeap}`
      : 'the year before had no second Addaru';
  }
  if (computed === null) return 'not seen that day';
  if (observation.kind === 'lunar six') return `${computed.toFixed(1)} UŠ`;
  if (observation.relation === 'near') return `${cubitsText(computed)} away`;
  const opposite: Record<string, string> = {
    'in front of': 'behind',
    behind: 'in front of',
    above: 'below',
    below: 'above',
  };
  const relation = computed >= 0 ? observation.relation : (opposite[observation.relation] ?? '');
  return `${cubitsText(computed)} ${relation}`;
}

/** What the tablet records, in the same terms. */
export function recordedText(verdict: Verdict): string {
  const { observation } = verdict;
  if (observation.kind === 'leap') return `the year before had ${observation.previousLeap}`;
  if (observation.kind === 'lunar six') return `${String(observation.us)} UŠ`;
  if (observation.relation === 'near') return 'within the cluster';
  return observation.cubits === undefined
    ? observation.relation
    : `${cubitsText(observation.cubits)} ${observation.relation}`;
}

/** The stars VAT 4956 names, by Bright Star Catalogue number. */
const STAR_NAMES: Readonly<Record<number, string>> = {
  1165: 'η Tauri (Pleiades)',
  2990: 'β Geminorum',
  3429: 'ε Cancri (Praesepe)',
  3982: 'Regulus',
  4540: 'β Virginis',
  5685: 'β Librae',
  6134: 'Antares',
  7776: 'β Capricorni',
};

/** A body as the record names it: "Moon", "Venus", "β Virginis". */
export function bodyName(body: Body): string {
  if (typeof body === 'object') return STAR_NAMES[body.star] ?? `HR ${String(body.star)}`;
  return `${body.charAt(0).toUpperCase()}${body.slice(1)}`;
}

/** The bodies a record is about, to point out in the sky: none for a calendar note. */
export function recordBodies(observation: Observation): readonly Body[] {
  if (observation.kind === 'position') return [observation.body, observation.reference];
  if (observation.kind === 'lunar six') return ['moon', 'sun'];
  return [];
}

/** Differences use the direction named by the scribe as positive. */
export function reasonText({ observation, computed, fits }: Verdict): string {
  if (observation.kind === 'leap') return 'Calendar assumption, no sky measurement';
  if (computed === null) return 'No interval in the required order';
  if (observation.kind === 'position') {
    if (observation.relation === 'near')
      return `Limit ${cubitsText(observation.cubits ?? NEAR_CUBITS)}`;
    if (observation.cubits === undefined) return fits ? 'Direction agrees' : 'Direction disagrees';
  }
  const timing = observation.kind === 'lunar six';
  const target = timing ? observation.us : observation.cubits;
  if (target === undefined) return '';
  const difference = computed - target;
  const tolerance = timing ? timingTolerance(target) : POSITION_TOLERANCE_CUBITS;
  const wrong = !timing && computed <= 0 ? 'Direction disagrees · ' : '';
  return `${wrong}Δ ${difference > 0 ? '+' : ''}${difference.toFixed(2)} ${timing ? 'UŠ' : 'cubits'} (±${String(tolerance)})`;
}
