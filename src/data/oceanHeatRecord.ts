/**
 * How much heat the ocean holds, year by year (#527), as two analyses of the same measurements
 * have it, each with its range, for the top 700 m and the top 2,000 m; where all the heat the
 * Earth has gained since 1971 went; and how much more the Earth takes in than it gives back,
 * measured from space. In zettajoules (10²¹ J) and W/m².
 */

import type * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { EnergyImbalanceSchema } from './contracts/climateSeries';
import { OceanHeatSeriesSchema } from './contracts/frozenGroundOceanHeat';

type HeatFile = v.InferOutput<typeof OceanHeatSeriesSchema>;
type ImbalanceFile = v.InferOutput<typeof EnergyImbalanceSchema>;

export interface HeatRow {
  readonly year: number;
  /** ZJ, against the analysis's own 2006–2015 mean, with the range's two ends. */
  readonly value: number;
  readonly low: number;
  readonly high: number;
}

export interface HeatLine {
  readonly id: string;
  readonly name: string;
  /** The layer of the sea, as the maps name it: `0-700 m` or `0-2000 m`. */
  readonly layer: string;
  /** Oldest first. */
  readonly rows: readonly HeatRow[];
}

export type HeatPart = 'ocean' | 'land' | 'ice' | 'air';

export interface OceanHeatRecord {
  readonly lines: readonly HeatLine[];
  /** Where the heat gained since 1971 had gone by `year`: each part's share, 0 to 1. */
  readonly gone: {
    readonly year: number;
    readonly shares: readonly { readonly id: HeatPart; readonly share: number }[];
  };
  /** Each year's mean of what the Earth took in less what it gave back, W/m². */
  readonly imbalance: readonly { readonly year: number; readonly value: number }[];
}

/** The inventory's own series for each part, and for all of them. */
const PARTS: readonly (readonly [HeatPart, string])[] = [
  ['ocean', 'ocean-full-depth'],
  ['land', 'land'],
  ['ice', 'cryosphere'],
  ['air', 'atmosphere'],
];
const WHOLE = 'total';

const NAMES: Readonly<Record<string, string>> = {
  'iap-0-700m': 'IAP',
  'iap-0-2000m': 'IAP',
  'ncei-0-700m': 'NOAA NCEI',
  // The deeper layer is given only as running means, each at the middle of its five years.
  'ncei-0-2000m': 'NOAA NCEI, 5-year means',
};

/** The shares in the last year that every part has: the land, the ice and the air end first. */
function goneBy({ inventory }: HeatFile): OceanHeatRecord['gone'] {
  const valuesOf = (id: string): ReadonlyMap<number, number> => {
    const series = inventory.series.find((each) => each.id === id);
    if (series === undefined) throw new Error(`No heat inventory for ${id}`);
    return new Map(series.years.map((at, index) => [Math.floor(at), series.values[index] ?? 0]));
  };
  const whole = valuesOf(WHOLE);
  const year = Math.max(...whole.keys());
  const all = whole.get(year) ?? 0;
  return {
    year,
    shares: PARTS.map(([id, series]) => ({ id, share: (valuesOf(series).get(year) ?? 0) / all })),
  };
}

function oceanHeatRecord(heat: HeatFile, { yearly }: ImbalanceFile): OceanHeatRecord {
  return {
    lines: heat.oceanHeat.analyses.flatMap(({ series }) =>
      series.map(({ id, label, layer, years, values, low, high }) => ({
        id,
        name: NAMES[id] ?? label,
        layer,
        rows: years.map((at, index) => ({
          year: Math.floor(at),
          value: values[index] ?? 0,
          low: low[index] ?? 0,
          high: high[index] ?? 0,
        })),
      })),
    ),
    gone: goneBy(heat),
    imbalance: yearly.years.map((year, index) => ({ year, value: yearly.values[index] ?? 0 })),
  };
}

export async function loadOceanHeatRecord(
  base: string,
  fetchJson: Fetch,
): Promise<OceanHeatRecord> {
  const [heat, imbalance] = await Promise.all([
    getJson(fetchJson, `${base}data/ocean-heat/index.json`, OceanHeatSeriesSchema),
    getJson(fetchJson, `${base}data/ocean-heat/imbalance.json`, EnergyImbalanceSchema),
  ]);
  return oceanHeatRecord(heat, imbalance);
}
