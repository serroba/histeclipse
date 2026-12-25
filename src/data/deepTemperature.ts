/**
 * Two records of deep time's temperature (#534): PhanDA, the global mean of each geological stage
 * since 485 Ma, by data assimilation; and CENOGRID, the deep sea's oxygen isotopes since 67 Ma,
 * which follow the cold and the ice together and are not a temperature.
 */

import type * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { CenogridSchema, PhandaSchema } from './contracts/deepSeries';

/** A geological stage's global mean, °C, and the 5th to 95th percentile of the ensemble. */
export interface StageMean {
  readonly stage: string;
  /** Its young and old ends, Ma. */
  readonly top: number;
  readonly base: number;
  readonly mean: number;
  readonly low: number;
  readonly high: number;
}

/** Oxygen isotopes in deep-sea shells, ‰, by age, youngest first: higher is colder or icier. */
export type Isotopes = readonly (readonly [ma: number, d18O: number])[];

function stagesOf(file: v.InferOutput<typeof PhandaSchema>): StageMean[] {
  return file.stages.map(([, top, base, low, , mean, , high], index) => ({
    stage: file.names[index]?.[2] ?? '',
    top,
    base,
    mean,
    low,
    high,
  }));
}

export async function loadStageMeans(base: string, fetchJson: Fetch): Promise<StageMean[]> {
  return stagesOf(await getJson(fetchJson, `${base}phanda/index.json`, PhandaSchema));
}

export async function loadIsotopes(base: string, fetchJson: Fetch): Promise<Isotopes> {
  const { smooth } = await getJson(fetchJson, `${base}cenogrid/index.json`, CenogridSchema);
  return smooth.map(([ma, d18O]) => [ma, d18O] as const);
}

/** The stage a moment is in; null before the first. Where two hold it (the PETM), the shorter. */
export function stageAt(stages: readonly StageMean[], ma: number): StageMean | null {
  const holding = stages.filter(({ top, base }) => ma >= top && ma <= base);
  return holding.sort((a, b) => a.base - a.top - (b.base - b.top))[0] ?? null;
}

/** The isotopes at a moment, from the nearest value; null beyond the record. */
export function isotopesAt(isotopes: Isotopes, ma: number): number | null {
  const oldest = isotopes.at(-1);
  if (oldest === undefined || ma > oldest[0]) return null;
  const [, d18O] = isotopes.reduce(
    (best, each) => (Math.abs(each[0] - ma) < Math.abs(best[0] - ma) ? each : best),
    oldest,
  );
  return d18O;
}
