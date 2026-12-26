/**
 * The glass (#2062), worked out apart from the page: all CO₂ people have added since 1850 as the
 * level in a glass, with a line for 1.5 and 2 °C. Up to the budget's last measured year there is
 * one glass, of what was counted. After it there are four, one for each group of the IPCC's
 * mitigation pathways: how high each fills, where it stops, and how far it comes down again.
 */

import type { BudgetYear } from '../../data/carbonBudget';
import type { EmissionPathways, PathwayGroup } from '../../data/emissionPathways';

/** Less than this, Gt, is no change in a level: the runs' medians waver by a few. */
const STEADY = 15;
/** Heights are given as parts of the tallest any run's range reaches, with this much air above. */
const HEADROOM = 1.03;

/** The warmings with a line, the lowest first. */
const WARMINGS = ['1.5', '2'] as const;

export interface GlassLine {
  /** The warming it stands for: "1.5 °C". */
  readonly name: string;
  /** How high, 0 to 1. */
  readonly at: number;
}

export interface Glass {
  readonly id: PathwayGroup['id'] | 'measured';
  readonly name: string;
  /** All CO₂ added, in words: "3,020". */
  readonly amount: string;
  /** What the level is doing: "still filling". */
  readonly doing: string;
  /** How high it was filled by what was counted, 0 to 1; the rest of the level is modelled. */
  readonly counted: number;
  /** The level, 0 to 1. */
  readonly level: number;
  /** The highest the level has been; the level itself while it has not come down. */
  readonly peak: number;
  /** Where 90% of the group's runs are; null for what was counted. */
  readonly range: { readonly low: number; readonly high: number } | null;
  /** The group explained, for the glass tapped; null for what was counted. */
  readonly about: string | null;
}

export interface GlassView {
  /** What is in the glass counted; null past today, where the sentence above says it. */
  readonly title: string | null;
  readonly glasses: readonly Glass[];
  readonly lines: readonly GlassLine[];
  /** What the lines mean, and the newer estimate. */
  readonly note: string;
  /** The year in a sentence, for the chip; null while it is a year the budget has. */
  readonly text: string | null;
}

const spaced = (text: string): string => text.replaceAll(' °C', '\u00a0°C');

/** Billions of tonnes, to the nearest ten. */
function tens(gt: number): string {
  return (Math.round(gt / 10) * 10).toLocaleString('en-US');
}

function sumTo(years: readonly BudgetYear[], last: number): number {
  return years.reduce((sum, { year, emitted }) => (year <= last ? sum + emitted : sum), 0);
}

/** How far a level is below the first line it has not reached. */
function belowLine(level: number, lines: readonly GlassLine[], top: number): string {
  const next = lines.find(({ at }) => at > level);
  return next === undefined
    ? 'past every line'
    : `${tens((next.at - level) * top)} below the ${next.name} line`;
}

/** What a group's level is doing in its `index`th year. */
function doingOf(best: readonly number[], index: number): { peak: number; doing: string } {
  const level = best[index] ?? 0;
  const peak = Math.max(...best.slice(0, index + 1));
  const before = best[index - 1] ?? 0;
  if (peak - level > STEADY) return { peak, doing: `down ${tens(peak - level)}` };
  return { peak: level, doing: level - before > 1 ? 'still filling' : 'holding steady' };
}

/** When a group reaches net zero, its warming, and what puts a run in it. */
function aboutOf(group: PathwayGroup, index: number, year: number, last: number): string {
  const { name, rule, runs, netZero, warming } = group;
  const zero =
    netZero.year === null
      ? 'None of its runs reaches net zero this century, so the level keeps rising.'
      : `Net zero in about ${String(netZero.year)}: from then on, at least as much CO₂ is taken out as is released.`;
  const some =
    netZero.runs === runs || netZero.year === null
      ? ''
      : ` ${String(runs - netZero.runs)} of its runs do not get there by ${String(last)}.`;
  const then = warming[index]?.toFixed(1) ?? '';
  const end = warming.at(-1)?.toFixed(1) ?? '';
  const warm =
    year === last
      ? `Warming in ${String(last)}: ${end} °C.`
      : `Warming: ${then} °C in ${String(year)}, ${end} °C in ${String(last)}.`;
  return spaced(`${name}. ${zero}${some} ${warm} ${rule} The middle of ${String(runs)} runs.`);
}

export function glassView(
  years: readonly BudgetYear[],
  paths: EmissionPathways,
  shown: number,
): GlassView | null {
  const counted = years.filter(({ projected }) => !projected);
  const first = counted[0]?.year;
  const last = counted.at(-1)?.year;
  if (first === undefined || last === undefined || shown < first) return null;
  // The paths add to what was counted before their first year.
  const base = sumTo(counted, paths.first - 1);
  const top = (base + Math.max(...paths.groups.flatMap(({ added }) => added.high))) * HEADROOM;
  const [ipcc, newer] = paths.left;
  const lines =
    ipcc === undefined
      ? []
      : WARMINGS.map((degrees) => ({
          name: `${degrees}\u00a0°C`,
          at: (sumTo(counted, ipcc.from - 1) + ipcc.below[degrees]) / top,
        }));
  const note = spaced(
    `Each line: an even chance of staying below that warming, as the IPCC put it in 2021.${
      newer === undefined
        ? ''
        : ` A newer estimate puts them lower: from ${String(newer.from)}, ${tens(newer.below['1.5'])} billion tonnes are left for 1.5 °C.`
    }`,
  );
  const total = sumTo(counted, last);
  if (shown <= last) {
    const level = sumTo(counted, shown);
    return {
      title: `All CO₂ added since ${String(first)}, by ${String(shown)}, billion tonnes`,
      glasses: [
        {
          id: 'measured',
          name: 'The world',
          amount: tens(level),
          doing: belowLine(level / top, lines, top),
          counted: level / top,
          level: level / top,
          peak: level / top,
          range: null,
          about: null,
        },
      ],
      lines,
      note,
      text: null,
    };
  }
  const year = Math.min(shown, paths.last);
  const index = year - paths.first;
  const levels = paths.groups.map(({ added }) => base + (added.best[index] ?? 0));
  return {
    title: null,
    glasses: paths.groups.map((group, at) => {
      const { low, best, high } = group.added;
      const level = levels[at] ?? base;
      const { peak, doing } = doingOf(best, index);
      return {
        id: group.id,
        name: spaced(group.name),
        amount: tens(level),
        doing,
        counted: Math.min(total, level) / top,
        level: level / top,
        peak: (base + peak) / top,
        range: { low: (base + (low[index] ?? 0)) / top, high: (base + (high[index] ?? 0)) / top },
        about: aboutOf(group, index, year, paths.last),
      };
    }),
    lines,
    note,
    text: `By ${String(year)}: ${tens(Math.min(...levels))} to ${tens(Math.max(...levels))} billion tonnes of CO₂ added since ${String(first)}, by the path taken. Modelled, not a forecast; ${tens(total)} were counted by ${String(last)}.`,
  };
}
