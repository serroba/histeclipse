/**
 * How much of the world is brightly lit at night, each year since 1992 (#2081,
 * `public/data/night-lights-world.json`), written by the pipeline's `night-lights` command: the
 * maps on the globe (`nightLights.ts`) added up, so what is said of a year needs nothing from
 * Histeclipse Earth.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER } from './header';

const whole = v.pipe(v.number(), v.integer());
const text = v.pipe(v.string(), v.minLength(1));

/** The file's contract, published by `dataContracts.test.ts` (#1320). */
export const NightLightsWorldSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    units: v.strictObject({ bright: text, north: text }),
    first: whole,
    last: whole,
    /** Thousands of square kilometres lit brighter than 30 of 63, in each year. */
    bright: v.array(v.pipe(whole, v.minValue(1))),
    /** The latitude of the northernmost light on each year's map: some stop short of cities. */
    north: v.array(v.pipe(v.number(), v.minValue(0), v.maxValue(90))),
  }),
  v.check(
    ({ first, last, bright, north }) =>
      [bright, north].every((each) => each.length === last - first + 1),
    'figures for each year',
  ),
);

export type NightLightsWorld = v.InferOutput<typeof NightLightsWorldSchema>;

export function loadNightLightsWorld(base: string, fetchJson: Fetch): Promise<NightLightsWorld> {
  return getJson(fetchJson, `${base}data/night-lights-world.json`, NightLightsWorldSchema);
}
