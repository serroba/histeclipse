/**
 * The global carbon budget (#535, Global Carbon Project): the CO₂ people emit each year, from
 * fossil fuels and from changes in land use, and where it went, to the air, the ocean, the land
 * and cement. Read here from 1850, when both sources are given, in billions of tonnes of CO₂;
 * what the source cannot place is kept as its own number.
 */

import type * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { GlobalBudgetSchema } from './contracts/carbonBudget';

type BudgetFile = v.InferOutput<typeof GlobalBudgetSchema>;

const SOURCES = ['fossil', 'landUse'] as const;
const SINKS = ['atmosphere', 'ocean', 'land', 'cement'] as const;

export type BudgetTerm = (typeof SOURCES)[number] | (typeof SINKS)[number];

/** A term in a year, Gt CO₂; its one sigma where the source gives one for that year. */
interface BudgetValue {
  readonly gt: number;
  readonly error: number | null;
}

export interface BudgetYear {
  readonly year: number;
  readonly terms: Readonly<Record<BudgetTerm, BudgetValue>>;
  readonly emitted: number;
  /** Emitted, less all that was found: below zero, more was found than emitted. */
  readonly unplaced: number;
  /** The source's projection, not yet measured. */
  readonly projected: boolean;
}

/** The first year with both sources of CO₂. */
const FROM = 1850;

/** A term's one sigma, GtC; null where the source's notes do not reach. */
function sigmaOf(file: BudgetFile, term: BudgetTerm, year: number, gtc: number): number | null {
  if (year < file.budgetFrom || term === 'cement') return null;
  if (term === 'fossil') return gtc * file.sigma.fossil.relative;
  if (term === 'atmosphere' && year < file.sigma.atmosphere.from) return null;
  return file.sigma[term].gtc;
}

/** The file's rows as years, oldest first. */
function budgetYears(file: BudgetFile): BudgetYear[] {
  return file.rows.slice(FROM - file.first).map((row, index) => {
    const year = FROM + index;
    const value = (term: BudgetTerm): BudgetValue => {
      const gtc = row[file.columns.indexOf(term)] ?? 0;
      const sigma = sigmaOf(file, term, year, gtc);
      return { gt: gtc * file.co2PerC, error: sigma === null ? null : sigma * file.co2PerC };
    };
    const terms = {
      fossil: value('fossil'),
      landUse: value('landUse'),
      atmosphere: value('atmosphere'),
      ocean: value('ocean'),
      land: value('land'),
      cement: value('cement'),
    };
    const sum = (names: readonly BudgetTerm[]): number =>
      names.reduce((total, name) => total + terms[name].gt, 0);
    const emitted = sum(SOURCES);
    return {
      year,
      terms,
      emitted,
      unplaced: emitted - sum(SINKS),
      projected: file.projected.includes(year),
    };
  });
}

export async function loadCarbonBudget(url: string, fetchJson: Fetch): Promise<BudgetYear[]> {
  return budgetYears(await getJson(fetchJson, url, GlobalBudgetSchema));
}
