/**
 * The time ladder (#1486): which clock reaches which years, from one year ago to the age of the
 * Earth, each bar as far as a source says it reaches, with the source's own words. A method no
 * source has been checked for is left off rather than drawn without one. Pure; the ranges are
 * content, in timeLadder.json.
 */

import ladderJson from './timeLadder.json' with { type: 'json' };
import { METHODS, type MethodId } from './datingMethods';
import type { SourceId } from './registry';

/** How a quotation was read: the paper's full text, its abstract, or its title. */
type Read = 'full text' | 'abstract' | 'title';

export interface Span {
  /** The youngest age it dates, years; null where its source does not say. */
  readonly from: number | null;
  /** The oldest, years. */
  readonly to: number;
  /** Its source gives the ends in words ("several hundred thousand"), not to the year. */
  readonly rough?: boolean;
  /** It reaches older still than `to` ("older than 1 Ga"). */
  readonly beyond?: boolean;
  readonly source: SourceId;
  readonly quote: string;
  readonly read: Read;
}

interface Earth {
  readonly years: number;
  readonly source: SourceId;
  readonly quote: string;
  readonly read: Read;
}

// Content in timeLadder.json; timeLadder.test.ts checks every entry's shape and sources.
const LADDER = ladderJson as {
  readonly earth: Earth;
  readonly spans: Readonly<Partial<Record<MethodId, Span>>>;
};

/** The age of the Earth, the ladder's oldest end. */
export const EARTH = LADDER.earth;

/** One rung: a method and the years it reaches. */
export interface Rung {
  readonly method: MethodId;
  readonly name: string;
  readonly span: Span;
}

/** The rungs, the shortest reach first, so the ladder climbs. */
export function rungs(): readonly Rung[] {
  return (Object.entries(LADDER.spans) as [MethodId, Span][])
    .map(([method, span]) => ({ method, name: METHODS[method].name, span }))
    .sort((a, b) => a.span.to - b.span.to);
}

/** The ladder's youngest end, years: one year ago. */
const YOUNGEST = 1;

/** Where `years` lies along the ladder, 0 at one year ago and 1 at the age of the Earth. */
export function place(years: number): number {
  const clamped = Math.min(Math.max(years, YOUNGEST), EARTH.years);
  return Math.log10(clamped / YOUNGEST) / Math.log10(EARTH.years / YOUNGEST);
}

/** How many years ago a calendar year was, from `thisYear` (astronomical years: 0 is 1 BCE). */
export function yearsAgo(year: number, thisYear: number = new Date().getUTCFullYear()): number {
  return thisYear - year;
}

/** Whether a rung reaches `years` ago; an unstated young end counts as reaching it. */
export function reaches(span: Span, years: number): boolean {
  return (span.from === null || span.from <= years) && (span.beyond === true || years <= span.to);
}

/** A number of years in words: "150 years", "55,000 years", "1 million years", "4.55 billion years". */
export function yearsText(years: number): string {
  if (years >= 1e9)
    return `${(years / 1e9).toLocaleString('en', { maximumFractionDigits: 2 })} billion years`;
  if (years >= 1e6)
    return `${(years / 1e6).toLocaleString('en', { maximumFractionDigits: 2 })} million years`;
  return `${Math.round(years).toLocaleString('en')} ${years === 1 ? 'year' : 'years'}`;
}

/** A rung's reach in words: "1 year to 55,000 years", "up to 500,000 years", "… and older". */
export function spanText(span: Span): string {
  const about = span.rough === true ? 'about ' : '';
  const to = `${about}${yearsText(span.to)}${span.beyond === true ? ' and older' : ''}`;
  if (span.from === null) return `up to ${to}`;
  // One year is the scale's end, not a rough reading of "as young as one year".
  const from = span.from === 1 ? yearsText(1) : `${about}${yearsText(span.from)}`;
  return `${from} to ${to}`;
}
