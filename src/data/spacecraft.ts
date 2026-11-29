/**
 * Every craft sent beyond Earth orbit, and those that set out but never left (#350):
 * `public/data/spacecraft.json`, written by the pipeline's `spacecraft` command from Jonathan
 * McDowell's GCAT (CC BY 4.0) and NASA NSSDCA's Chronology of Lunar and Planetary Exploration.
 * Each craft has its phases: a stretch about one body (Earth, the Sun, the Moon, a planet),
 * when it began and ended, how it ended, and where it went next. Dates are GCAT's, to the
 * minute where known, ending in "?" where it is unsure. With them, by name, a few that stayed
 * in Earth orbit (#795: the Hubble Space Telescope), from GCAT's satellite catalogue.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { column } from '../util/column';
import { HEADER_ADDED } from './header';

/** A GCAT date: "1977", "1979-05", "1977-08-22" or "1977-08-22T08:24", "?" if unsure. */
const When = v.pipe(v.string(), v.regex(/^\d{4}(-\d{2}(-\d{2}(T\d{2}:\d{2})?)?)?\??$/));

const PhaseSchema = v.tuple([
  column('body', v.pipe(v.string(), v.minLength(1))),
  column('began', v.nullable(When)),
  column('ended', v.nullable(When)),
  column('howEnded', v.string()),
  column('next', v.string()),
]);

const CraftSchema = v.strictObject({
  /** GCAT's id: "D" for a craft beyond Earth orbit, "S" for one in its satellite catalogue. */
  id: v.pipe(v.string(), v.regex(/^[DS]\d+$/)),
  name: v.pipe(v.string(), v.minLength(1)),
  cospar: v.string(),
  /** NSSDCA's identifier for its page on the craft, or its carrier's; null where it has none. */
  nssdc: v.nullable(v.string()),
  launchTag: v.string(),
  launch: When,
  owner: v.string(),
  state: v.string(),
  crewed: v.boolean(),
  part: v.boolean(),
  parent: v.nullable(v.string()),
  phases: v.pipe(v.array(PhaseSchema), v.minLength(1)),
  about: v.optional(v.string()),
  mission: v.optional(v.string()),
  /** A craft that stays about Earth (#795): its orbit's heights above the ground, km, its tilt
   * to the equator, degrees, and when they were measured. */
  orbit: v.optional(
    v.strictObject({
      perigeeKm: v.pipe(v.number(), v.minValue(0)),
      apogeeKm: v.pipe(v.number(), v.minValue(0)),
      inclinationDeg: v.pipe(v.number(), v.minValue(0), v.maxValue(180)),
      measured: When,
    }),
  ),
  landing: v.optional(
    v.strictObject({
      world: v.string(),
      lat: v.nullable(v.number()),
      lon: v.nullable(v.number()),
      date: v.nullable(When),
      site: v.string(),
    }),
  ),
});

const NeverLeftSchema = v.strictObject({
  name: v.pipe(v.string(), v.minLength(1)),
  launch: v.pipe(v.string(), v.regex(/^\d{4}-\d{2}(-\d{2})?$/)),
  about: v.string(),
  nssdc: v.nullable(v.string()),
});

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const SpacecraftSchema = v.strictObject({
  schemaVersion: v.literal(2),
  ...HEADER_ADDED,
  /** The two catalogues' pages; version 1 called these `sources` (#1318). */
  links: v.strictObject({
    gcat: v.pipe(v.string(), v.url()),
    nssdca: v.pipe(v.string(), v.url()),
  }),
  craft: v.array(CraftSchema),
  /** The craft in the layer that never left Earth orbit (#795), each a named exception. */
  aboutEarth: v.array(CraftSchema),
  neverLeft: v.array(NeverLeftSchema),
});

export type Craft = v.InferOutput<typeof CraftSchema>;
export type CraftPhase = Craft['phases'][number];
export type Spacecraft = v.InferOutput<typeof SpacecraftSchema>;

export async function loadSpacecraft(url: string, fetchJson: Fetch): Promise<Spacecraft> {
  return getJson(fetchJson, url, SpacecraftSchema);
}

/** The bodies a craft went to, in order: the Moon, the planets, comets, asteroids, L points. */
export function destinations(craft: Craft): readonly string[] {
  const out: string[] = [];
  for (const [body] of craft.phases) {
    if (body === 'Earth' || body === 'Sun' || out.includes(body)) continue;
    out.push(body);
  }
  return out;
}

/** Each GCAT date read once (#767): the launches ask for the same few thousand every frame. */
const GCAT_JDS = new Map<string, number>();

/** JD of a GCAT date: "1977-08-22T08:24", "1979-04-30", "1979-05" (its middle), "1979". */
export function gcatJd(text: string): number {
  const known = GCAT_JDS.get(text);
  if (known !== undefined) return known;
  const jd = readGcatJd(text);
  GCAT_JDS.set(text, jd);
  return jd;
}

function readGcatJd(text: string): number {
  const plain = text.replace('?', '');
  const [date = plain, time = '00:00'] = plain.split('T');
  const [year = '2000', month, day] = date.split('-');
  const iso =
    month === undefined
      ? `${year}-07-02`
      : day === undefined
        ? `${year}-${month}-15`
        : `${year}-${month}-${day}`;
  return Date.parse(`${iso}T${time}:00Z`) / 86_400_000 + 2_440_587.5;
}
