/**
 * Who was in a region before and after the people on its card (#2213): the nearest time either
 * way with someone found there, and how many. Only that people were found there at both times:
 * nothing says those later came from those before. Pure.
 */

import {
  cellRows,
  FIRST_ROUND_YEAR,
  roundYear,
  whenText,
  type AncientGenomes,
  type KeepDating,
} from '../../data/ancientGenomes';
import { PRESENT_YEAR } from '../../time/present';
import { astronomicalYear, formatYear } from '../../time/year';
import { elementAt } from '../../util/arrays';
import type { RelatedStep } from '../../ui/markerCard';

/** How far from the year shown the people counted may be dated. */
const WINDOW = 250;
/** How far past the nearest person to stop, so they are counted and few of this card's are. */
const PAST = 150;

/** A time with people in the same region: astronomical year, and their rows in the file. */
export interface OtherTime {
  readonly year: number;
  readonly rows: readonly number[];
}

export interface BeforeAfter {
  readonly earlier: OtherTime | null;
  readonly later: OtherTime | null;
}

/** The nearest times before and after `year` with people found in `cell`, or null. */
export function beforeAfter(
  data: AncientGenomes,
  cell: number,
  year: number,
  keep: KeepDating,
): BeforeAfter {
  let [before, after] = [-Infinity, Infinity];
  for (const [at, bp, , , dating] of data.genomes) {
    if (at !== cell || !keep(dating)) continue;
    const when = 1950 - bp;
    if (when < year - WINDOW) before = Math.max(before, when);
    if (when > year + WINDOW) after = Math.min(after, when);
  }
  // A time that counts the person found, not one held at the bar's end with only this card's own.
  const at = (then: number, found: number): OtherTime | null =>
    Math.abs(then - found) <= WINDOW
      ? { year: then, rows: cellRows(data, cell, then, keep) }
      : null;
  const [back, on] = [Math.floor((before - PAST) / 100), Math.ceil((after + PAST) / 100)];
  return {
    earlier: at(Math.max(FIRST_ROUND_YEAR, roundYear(back)), before),
    later: at(Math.min(PRESENT_YEAR, roundYear(on)), after),
  };
}

/** The steps a card offers to them, each saying how many, and that it moves time. */
export function beforeAfterSteps(
  { earlier, later }: BeforeAfter,
  go: (to: OtherTime) => void,
): readonly RelatedStep[] {
  const step = (label: string, to: OtherTime | null): RelatedStep[] => {
    if (to === null) return [];
    const count = to.rows.length;
    const when = whenText(to.year - WINDOW, to.year + WINDOW);
    return [
      {
        label,
        explain: `${count === 1 ? '1 person' : `${count.toLocaleString('en')} people`} found in this region, dated ${when}. Takes the globe to ${formatYear(astronomicalYear(to.year))}.`,
        run: () => {
          go(to);
        },
      },
    ];
  };
  return [...step('Who was here earlier?', earlier), ...step('Who was here later?', later)];
}

/** The region a card's rows are in: they are all of one. */
export function cellOf(data: AncientGenomes, rows: readonly number[]): number {
  return elementAt(data.genomes, elementAt(rows, 0))[0];
}
