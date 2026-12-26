/**
 * The maps of Rain, drought and heat (#530) and the yearly records behind them, read from the
 * three files the site serves: `precipitation/`, `extremes/` and `drought/`. Each map's index,
 * its image and its lines come together, so the panel and the globe show one thing.
 */

import type * as v from 'valibot';

import { DroughtSchema, ExtremesSchema, PrecipitationSchema } from '../../data/contracts/trendMaps';
import type { RainMapId } from '../../data/rainMaps';
import { getJson, type Fetch } from '../../util/fetchJson';

export interface RainLine {
  readonly id: 'gpcc' | 'gpcp' | 'wettest' | 'hottest' | 'drought';
  readonly name: string;
  readonly years: readonly number[];
  readonly values: readonly number[];
}

export interface RainRecord {
  readonly id: RainMapId;
  /** The map's image, from the site's root. */
  readonly image: string;
  readonly period: readonly [first: number, last: number];
  /** The trend its colours reach at either end. */
  readonly bound: number;
  /** The mean trend over the cells with data. */
  readonly mean: number;
  readonly significantShare: number;
  readonly lines: readonly RainLine[];
}

type MapEntry = v.InferOutput<typeof DroughtSchema>['maps'][number];

function named<T extends { readonly id: string }>(list: readonly T[], id: string): T {
  const found = list.find((each) => each.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
}

function recordOf(
  id: RainMapId,
  folder: string,
  map: Omit<MapEntry, 'units'>,
  lines: readonly RainLine[],
): RainRecord {
  const { file, period, bound, mean, significantShare } = map;
  return { id, image: `data/${folder}/${file}`, period, bound, mean, significantShare, lines };
}

/** The record of the map picked, from its file. */
export async function loadRainRecord(
  id: RainMapId,
  base: string,
  fetchJson: Fetch,
): Promise<RainRecord> {
  const url = (folder: string): string => `${base}data/${folder}/index.json`;
  if (id === 'drought') {
    const file = await getJson(fetchJson, url('drought'), DroughtSchema);
    const { years, dryShare } = named(file.curves, 'spei12');
    // The share of the land that was dry, as a percentage: plainer than the index's mean.
    const values = dryShare.map((share) => share * 100);
    const line = { id: 'drought', name: 'Land in drought', years, values } as const;
    return recordOf(id, 'drought', named(file.maps, 'spei12'), [line]);
  }
  if (id === 'wettest' || id === 'hottest') {
    const file = await getJson(fetchJson, url('extremes'), ExtremesSchema);
    const key = id === 'wettest' ? 'rx1day' : 'txx';
    const { years, values } = named(file.curves, key);
    const name = id === 'wettest' ? 'Wettest day' : 'Hottest day';
    return recordOf(id, 'extremes', named(file.maps, key), [{ id, name, years, values }]);
  }
  const file = await getJson(fetchJson, url('precipitation'), PrecipitationSchema);
  const gpcc = named(file.curves, 'gpcc-land');
  const gpcp = named(file.curves, 'gpcp-land');
  return recordOf(id, 'precipitation', named(file.maps, id), [
    { id: 'gpcc', name: 'GPCC, rain gauges', years: gpcc.years, values: gpcc.values },
    { id: 'gpcp', name: 'GPCP, satellites and gauges', years: gpcp.years, values: gpcp.values },
  ]);
}
