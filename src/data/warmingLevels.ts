/**
 * Projected annual changes at four global warming levels (#523). AR6 Chapter 4 pools model
 * simulations over the 20 years at each level. Table 4.5 gives the separate timing assessment
 * for each scenario. A null crossing means that estimate does not cross by 2100.
 */

import * as v from 'valibot';
import { valueAt } from '../util/arrays';
import { getJson, type Fetch } from '../util/fetchJson';
import { WarmingLevelsSchema } from './contracts/climateMaps';
import { nodeOffset } from './ensoComposites';
import { SCENARIOS, WARMING_LEVELS, type WarmingLevel, type WarmingVariable } from './warmingTypes';

export type WarmingLevels = v.InferOutput<typeof WarmingLevelsSchema>;

/** Check the assumptions shared by the point readout and the globe. */
const mapsSchema = v.pipe(
  WarmingLevelsSchema,
  v.check(({ columns, rows }) => columns === 361 && rows === 181, 'Expected the 1° globe grid'),
  v.check(
    ({ robustness: { robust, notRobust, conflicting } }) =>
      robust === 0 && notRobust === 128 && conflicting === 255,
    'Unexpected robustness codes',
  ),
  v.check(
    ({ variables, crossing }) =>
      [variables.temperature, variables.precipitation, crossing].every(({ levels }) =>
        WARMING_LEVELS.every((level) => levels.some((entry) => entry.level === level)),
      ),
    'Missing warming level',
  ),
  v.check(
    ({ crossing }) =>
      crossing.levels.every(
        ({ scenarios }) =>
          scenarios.length === SCENARIOS.length &&
          SCENARIOS.every((id) => scenarios.some((entry) => entry.scenario === id)),
      ),
    'Missing emissions scenario',
  ),
);

export async function loadWarmingLevels(url: string, fetchJson: Fetch): Promise<WarmingLevels> {
  return getJson(fetchJson, url, mapsSchema);
}

/** A map of a change on a grid of nodes, RGBA, north first: R the value, G the zero, on a scale. */
export interface ChangeGrid {
  readonly columns: number;
  readonly rows: number;
  readonly low: number;
  readonly high: number;
  readonly pixels: Uint8ClampedArray;
}

/** Both images are RGBA, north first. The greyscale mask repeats its byte in R, G and B. */
export interface WarmingMap extends ChangeGrid {
  readonly level: WarmingLevel;
  readonly variable: WarmingVariable;
  readonly models: number;
  readonly mask: Uint8ClampedArray;
}

export interface WarmingSample {
  readonly level: WarmingLevel;
  readonly lat: number;
  readonly lon: number;
  readonly value: number;
  readonly agreement: keyof WarmingLevels['robustness'];
}

/** The change at a node, or null where the map has none: B and A say whether G and R hold one. */
export function changeAt(map: ChangeGrid, at: number): number | null {
  if (valueAt(map.pixels, at + 2) === 0 || valueAt(map.pixels, at + 3) === 0) return null;
  return warmingValueAt(map, at);
}

/** R holds the change, G the zero reference on the same scale. `at` is an RGBA byte offset. */
export function warmingValueAt(map: ChangeGrid, at: number): number {
  const difference = valueAt(map.pixels, at) - valueAt(map.pixels, at + 1);
  return (difference * (map.high - map.low)) / 255;
}

/** The matching pixel in the greyscale image holds a category in its red channel. */
export function warmingAgreementAt(map: WarmingMap, at: number): WarmingSample['agreement'] {
  const mask = valueAt(map.mask, at);
  return mask === 0 ? 'robust' : mask === 128 ? 'notRobust' : 'conflicting';
}

/** Read the nearest node on both maps so agreement categories never blend. */
export function sampleWarming(map: WarmingMap, lat: number, lon: number): WarmingSample {
  const at = nodeOffset(lat, lon, map.columns);
  return {
    level: map.level,
    lat: 90 - Math.floor(at / 4 / map.columns),
    lon: ((at / 4) % map.columns) - 180,
    value: warmingValueAt(map, at),
    agreement: warmingAgreementAt(map, at),
  };
}

/** The packed maps resolve about 0.06°C or one percentage point per byte step. */
export function formatWarming(variable: WarmingVariable, value: number): string {
  const temperature = variable === 'temperature';
  const amount = Math.abs(value).toFixed(temperature ? 1 : 0);
  const sign = Number(amount) === 0 ? '' : value < 0 ? '−' : '+';
  return `${sign}${amount}${temperature ? '°C' : '%'}`;
}
