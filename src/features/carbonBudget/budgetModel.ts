/**
 * The chart of the carbon budget (#535), worked out apart from the page: a bar a year, what was
 * emitted above the line and where it went below, on one scale, so the two sides can be
 * compared; each term's value in the year shown; and the shares of all emitted since 1850.
 */

import type { BudgetTerm, BudgetYear } from '../../data/carbonBudget';

export const CHART_WIDTH = 1000;
export const CHART_HEIGHT = 400;
/** Shares are given from this many years on: before, a sink may have given back what it took. */
const SHARES_FROM = 50;

type Side = 'from' | 'to';

/** Every term, in the order it is stacked away from the line, and which side it is on. */
const TERMS: readonly { readonly id: BudgetTerm; readonly name: string; readonly side: Side }[] = [
  { id: 'fossil', name: 'Fossil fuels and cement', side: 'from' },
  { id: 'landUse', name: 'Land use', side: 'from' },
  { id: 'atmosphere', name: 'Air', side: 'to' },
  { id: 'ocean', name: 'Ocean', side: 'to' },
  { id: 'land', name: 'Plants and soil', side: 'to' },
  { id: 'cement', name: 'Set cement', side: 'to' },
];

interface BudgetKey {
  readonly id: BudgetTerm | 'unplaced';
  readonly name: string;
  readonly side: Side;
  /** Its value in the year shown, Gt CO₂, with its error where the source gives one. */
  readonly value: string;
}

interface BudgetShare {
  readonly id: BudgetTerm | 'unplaced';
  readonly name: string;
  /** Its part of all emitted, 0 to 1. */
  readonly share: number;
}

export interface BudgetView {
  readonly first: number;
  readonly last: number;
  readonly bars: readonly { readonly id: BudgetTerm; readonly d: string }[];
  readonly zeroY: number;
  /** Where the year shown is; null before the budget starts. */
  readonly cursorX: number | null;
  readonly key: readonly BudgetKey[];
  /** Where all emitted from 1850 to the year shown went. */
  readonly shares: readonly BudgetShare[];
  readonly sharesTitle: string;
  readonly text: string;
}

/** A number of gigatonnes: a true minus, one decimal. */
function said(gt: number): string {
  const text = Math.abs(gt).toFixed(1);
  return gt < 0 && text !== '0.0' ? `−${text}` : text;
}

/** How far a year's bars reach each way from the line, a term below zero counting on the other. */
function reach({ terms }: BudgetYear): { up: number; down: number } {
  let up = 0;
  let down = 0;
  for (const { id, side } of TERMS) {
    const { gt } = terms[id];
    if ((side === 'from') === gt >= 0) up += Math.abs(gt);
    else down += Math.abs(gt);
  }
  return { up, down };
}

/** Each term's bars as one path. */
function barsOf(
  years: readonly BudgetYear[],
  scale: { readonly high: number; readonly perGt: number; readonly width: number },
): BudgetView['bars'] {
  const paths = new Map<BudgetTerm, string>(TERMS.map(({ id }) => [id, '']));
  years.forEach(({ terms }, index) => {
    let up = 0;
    let down = 0;
    const x = (index * scale.width).toFixed(2);
    for (const { id, side } of TERMS) {
      const { gt } = terms[id];
      const size = Math.abs(gt);
      if (size === 0) continue;
      const above = (side === 'from') === gt >= 0;
      const top = above ? scale.high - up - size : scale.high + down;
      if (above) up += size;
      else down += size;
      const bar = `M${x},${(top * scale.perGt).toFixed(2)}h${scale.width.toFixed(2)}v${(size * scale.perGt).toFixed(2)}h-${scale.width.toFixed(2)}z`;
      paths.set(id, `${paths.get(id) ?? ''}${bar}`);
    }
  });
  return TERMS.map(({ id }) => ({ id, d: paths.get(id) ?? '' }));
}

/** What was emitted in a year, what the air kept, and what is not accounted for. */
export function budgetText(shown: BudgetYear | undefined, first: number): string {
  if (shown === undefined) return `The budget starts in ${String(first)}.`;
  const { year, emitted, terms, unplaced, projected } = shown;
  const air = terms.atmosphere.gt;
  const kept = air < 0 ? `the air lost ${said(-air)}` : `${said(air)} stayed in the air`;
  return `In ${String(year)}${projected ? ' (projected)' : ''}: people emitted ${said(emitted)} billion tonnes of CO₂; ${kept}.${
    Math.abs(unplaced) < 0.05
      ? ''
      : unplaced > 0
        ? ` ${said(unplaced)} is not accounted for.`
        : ` ${said(-unplaced)} more was found than emitted.`
  }`;
}

/** Where all emitted up to a year went, as parts of it. */
function sharesOf(years: readonly BudgetYear[]): BudgetShare[] {
  const total = (value: (year: BudgetYear) => number): number =>
    years.reduce((sum, year) => sum + value(year), 0);
  const emitted = total((year) => year.emitted);
  return [
    ...TERMS.filter(({ side }) => side === 'to').map(({ id, name }) => ({
      id,
      name,
      share: total(({ terms }) => terms[id].gt) / emitted,
    })),
    {
      id: 'unplaced' as const,
      name: 'Not accounted for',
      share: total((y) => y.unplaced) / emitted,
    },
  ];
}

export function budgetView(years: readonly BudgetYear[], year: number): BudgetView {
  const first = years[0]?.year ?? year;
  const last = years.at(-1)?.year ?? year;
  // Past the budget's last year, that one, named.
  const at = Math.min(year, last) - first;
  const shown = at < 0 ? undefined : years[at];
  const reaches = years.map(reach);
  const high = Math.max(...reaches.map(({ up }) => up));
  const low = Math.max(...reaches.map(({ down }) => down));
  const perGt = CHART_HEIGHT / (high + low);
  const width = CHART_WIDTH / years.length;
  const upTo = years.slice(0, at + 1).filter(({ projected }) => !projected);
  return {
    first,
    last,
    bars: barsOf(years, { high, perGt, width }),
    zeroY: high * perGt,
    cursorX: shown === undefined ? null : (at + 0.5) * width,
    key: [
      ...TERMS.map(({ id, name, side }) => {
        const value = shown?.terms[id];
        return {
          id,
          name,
          side,
          value:
            value === undefined
              ? '–'
              : `${said(value.gt)}${value.error === null ? '' : ` ± ${said(value.error)}`}`,
        };
      }),
      {
        id: 'unplaced',
        name: 'Not accounted for',
        side: 'to',
        value: shown === undefined ? '–' : said(shown.unplaced),
      },
    ],
    shares: upTo.length < SHARES_FROM ? [] : sharesOf(upTo),
    sharesTitle: `All emitted from ${String(first)} to ${String(upTo.at(-1)?.year ?? first)}`,
    text: budgetText(shown, first),
  };
}
