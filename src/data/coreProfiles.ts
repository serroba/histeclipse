/**
 * Measured lead-210 and caesium-137 down five sediment cores (`public/data/core-profiles.json`,
 * #1657), by the pipeline's `core-profiles` command from their studies' open tables: each matched
 * to its core in cores.json by the core's name and its study's DOI, and read when that core's
 * card opens. Activities in Bq/kg by depth in centimetres, each with its error where the table
 * gives one.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { column } from '../util/column';
import type { Core, Cores } from './cores';
import { HEADER } from './header';

const activity = v.nullable(v.number());
const error = v.nullable(v.pipe(v.number(), v.minValue(0)));

const RowSchema = v.tuple([
  column('depth', v.pipe(v.number(), v.minValue(0))),
  column('excessLead', activity),
  column('excessLeadError', error),
  column('caesium', activity),
  column('caesiumError', error),
]);

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const CoreProfilesSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.literal("depths in centimetres below the core's top; activities in Bq/kg"),
  columns: v.array(v.string()),
  profiles: v.array(
    v.strictObject({
      /** The core's name in cores.json, and its study's DOI there. */
      core: v.pipe(v.string(), v.minLength(1)),
      doi: v.pipe(v.string(), v.minLength(1)),
      /** The registry's source for the table. */
      source: v.pipe(v.string(), v.minLength(1)),
      /** Which table of the source. */
      table: v.pipe(v.string(), v.minLength(1)),
      /**
       * How its excess lead-210 was had: as the table gives it; worked out here as total lead-210
       * less radium-226; or a column labelled only "210Pb", kept as given.
       */
      excess: v.picklist(['given', 'computed', 'as labelled']),
      rows: v.pipe(v.array(RowSchema), v.minLength(2)),
    }),
  ),
});

export type CoreProfiles = v.InferOutput<typeof CoreProfilesSchema>;
export type CoreProfile = CoreProfiles['profiles'][number];

export async function loadCoreProfiles(url: string, fetchJson: Fetch): Promise<CoreProfiles> {
  return getJson(fetchJson, url, CoreProfilesSchema);
}

/** A core's measured profile, matched by its name and its study's DOI; undefined without one. */
export function profileOf(
  profiles: CoreProfiles,
  cores: Cores,
  core: Core,
): CoreProfile | undefined {
  const doi = cores.papers[core.paper]?.doi;
  return profiles.profiles.find((each) => each.core === core.name && each.doi === doi);
}
