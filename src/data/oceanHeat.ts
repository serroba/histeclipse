/**
 * Where the ocean has gained heat (#589): IAP v4.2's trend maps (`ocean-heat-map/`), the heat the
 * water column under each square metre gained per second, W/m², since 1960 (0–700 m, 0–2000 m)
 * and in the Argo years (2005–2025, 0–2000 m). Heat content, not temperature: its own diverging
 * colours, never the temperature legend's. Each map is an image on the 1° grid, 90°N first,
 * 180°W first: R the trend from −bound to +bound, B 255 where it is significant at 10%, A 255
 * where there is sea.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER_ADDED } from './header';
import { RASTER } from './raster';
import { column } from '../util/column';
import { HEAT_SCALE, trendColours } from './trendColours';

const text = v.pipe(v.string(), v.minLength(1));

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const OceanHeatSchema = v.strictObject({
  schemaVersion: v.literal(1),
  /** How its images hold their numbers (#1319). */
  raster: RASTER,
  ...HEADER_ADDED,
  credit: text,
  source: v.pipe(v.string(), v.url()),
  paper: v.pipe(v.string(), v.url()),
  licence: text,
  accessed: text,
  units: v.literal('W/m²'),
  unitsNote: text,
  sourceBaseline: text,
  significance: v.number(),
  encoding: text,
  columns: v.literal(361),
  rows: v.literal(181),
  maps: v.pipe(
    v.array(
      v.strictObject({
        id: text,
        file: text,
        period: v.tuple([column('first', v.number()), column('last', v.number())]),
        bound: v.pipe(v.number(), v.minValue(0.1)),
        mean: v.number(),
        significantShare: v.number(),
        layer: text,
      }),
    ),
    v.minLength(1),
  ),
});

export type OceanHeat = v.InferOutput<typeof OceanHeatSchema>;
export type OceanHeatMap = OceanHeat['maps'][number];

export async function loadOceanHeat(url: string, fetchJson: Fetch): Promise<OceanHeat> {
  return getJson(fetchJson, url, OceanHeatSchema);
}

/**
 * Losing heat: blue; gaining: orange to deep red; pale near no change; nothing over land. Its own
 * scale, never the temperature legend's.
 */
export function heatColours(packed: Uint8ClampedArray, bound: number): Uint8ClampedArray {
  return trendColours(packed, bound, HEAT_SCALE);
}

/** What a map shows, in words: its layer, its years, its mean and how much is significant. */
export function mapText(map: OceanHeatMap): string {
  const [first, last] = map.period;
  return `${map.layer}, ${String(first)}–${String(last)}: on average ${map.mean.toFixed(2)} W/m² gained; ${String(Math.round(map.significantShare * 100))}% of the sea significant at 10%.`;
}
