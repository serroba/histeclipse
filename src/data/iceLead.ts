/**
 * Lead in Greenland's ice since 1100 BCE (#2079, `public/data/ice-lead.json`), written by the
 * pipeline's `ice-lead` command from two ice cores: Renland, whose clean ice shows Rome's mines
 * and ends in 1833, and Hans Tausen, whose dusty ice hides them and runs on to 1995. Each is
 * against the lead that dust alone brought to its own ice, and they are never joined into one.
 */

import * as v from 'valibot';

import { column } from '../util/column';
import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER } from './header';

const integer = v.pipe(v.number(), v.integer());
const text = v.pipe(v.string(), v.minLength(1));
const positive = v.pipe(v.number(), v.gtValue(0));

const StepSchema = v.tuple([
  /** Its first and last year, astronomical: 1 BCE is 0. */
  column('first', integer),
  column('last', integer),
  /** The lead in its ice, in times the core's natural level: the median of its samples. */
  column('times', positive),
  column('samples', v.pipe(integer, v.minValue(1))),
]);

const CoreSchema = v.strictObject({
  id: v.picklist(['renland', 'hans-tausen']),
  name: text,
  /** Its id in the site's registry of sources. */
  source: text,
  /** Lead over cerium in its ice older than 2000 BCE: the natural level the rest is against. */
  ratio: positive,
  /** Nine in ten steps before 2000 BCE lie between these: a step within them is no rise. */
  natural: v.tuple([column('low', positive), column('high', positive)]),
  columns: v.tuple([
    v.literal('first'),
    v.literal('last'),
    v.literal('times'),
    v.literal('samples'),
  ]),
  /** Steps of 25 years, oldest first. */
  points: v.pipe(v.array(StepSchema), v.minLength(1)),
});

/** The file's contract, published by `dataContracts.test.ts` (#1320). */
export const IceLeadSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.strictObject({ times: text }),
  /** The core that shows the oldest mining first. */
  cores: v.pipe(v.array(CoreSchema), v.minLength(1)),
});

export type IceLead = v.InferOutput<typeof IceLeadSchema>;
export type LeadCore = IceLead['cores'][number];
export type LeadStep = LeadCore['points'][number];

export async function loadIceLead(base: string, fetchJson: Fetch): Promise<IceLead> {
  return getJson(fetchJson, `${base}data/ice-lead.json`, IceLeadSchema);
}

/** The step `year` falls in, from the first core that has one; null before and after them all. */
export function leadAt(
  cores: readonly LeadCore[],
  year: number,
): { readonly core: LeadCore; readonly step: LeadStep } | null {
  for (const core of cores) {
    const step = core.points.find(([first, last]) => year >= first && year <= last);
    if (step !== undefined) return { core, step };
  }
  return null;
}
