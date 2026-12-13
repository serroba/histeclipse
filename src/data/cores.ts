/**
 * Sediment cores dated by lead-210 and caesium-137 (`public/data/cores.json`, #1502), from
 * [Foucher et al.](foucher2021) 2021 (Earth System Science Data 13, 4951–4966, doi:10.5194/essd-13-4951-2021; data
 * doi:10.1594/PANGAEA.931493, CC BY 4.0), by the pipeline's `cores` command: each core's place,
 * when it was cored, where, the depths of its caesium-137 peaks, the fallout it records, the
 * lead-210 age models its study used, and the study.
 *
 * A core's mud reaches back as far as lead-210 can date it, 100 to 150 years from its top: so in
 * historical time, a core is marked in the years its mud could hold.
 */

import * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { HEADER } from './header';

const Depth = v.pipe(v.number(), v.minValue(0));
const Year = v.pipe(v.number(), v.integer());

/** The years caesium-137 marks in a core: first fallout, the bomb-test peak, two accidents. */
export const MARKER_YEARS = ['1954', '1963', '1986', '2011'] as const;
export type MarkerYear = (typeof MARKER_YEARS)[number];

/** Where a core was taken, as the database sorts them. */
const SETTINGS = ['lake', 'coast', 'sea', 'river', 'marsh', 'lagoon'] as const;
export type Setting = (typeof SETTINGS)[number];

const CoreSchema = v.strictObject({
  name: v.pipe(v.string(), v.minLength(1)),
  latitude: v.pipe(v.number(), v.minValue(-90), v.maxValue(90)),
  longitude: v.pipe(v.number(), v.minValue(-180), v.maxValue(180)),
  /** Its place estimated by the compilers from the study's map or names, not given in it. */
  estimated: v.boolean(),
  /** The year it was cored (the last, where over several); null where the study does not say. */
  cored: v.nullable(Year),
  setting: v.nullable(v.picklist(SETTINGS)),
  /** How deep each caesium-137 marker lies, centimetres below the top. */
  peaks: v.strictObject({
    '1954': v.optional(Depth),
    '1963': v.optional(Depth),
    '1986': v.optional(Depth),
    '2011': v.optional(Depth),
  }),
  /** The fallout the study found in it: 1963 bomb tests, 1986 Chernobyl, 2011 Fukushima. */
  events: v.array(v.picklist([1963, 1986, 2011])),
  /** Local releases of caesium the study found in it, by source ("Sellafield (UK)"). */
  releases: v.array(v.pipe(v.string(), v.minLength(1))),
  /** The lead-210 age models its study used, by abbreviation ("CRS"). */
  models: v.array(v.pipe(v.string(), v.regex(/^[A-Z]{2,6}$/))),
  /** Its average sedimentation rate from lead-210, centimetres a year, where given so. */
  rate: v.nullable(v.pipe(v.number(), v.gtValue(0))),
  /** Its study, an index into `papers`. */
  paper: v.pipe(v.number(), v.integer(), v.minValue(0)),
});

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const CoresSchema = v.pipe(
  v.strictObject({
    ...HEADER,
    schemaVersion: v.literal(1),
    units: v.literal("depths in centimetres below the core's top; rates in centimetres a year"),
    papers: v.array(
      v.strictObject({
        authors: v.pipe(v.string(), v.minLength(1)),
        doi: v.nullable(v.pipe(v.string(), v.minLength(1))),
        journal: v.nullable(v.string()),
        year: Year,
      }),
    ),
    cores: v.array(CoreSchema),
  }),
  v.check(
    (file) => file.cores.every((core) => core.paper < file.papers.length),
    'each core names a study in the file',
  ),
);

export type Cores = v.InferOutput<typeof CoresSchema>;
export type Core = Cores['cores'][number];
export type CorePaper = Cores['papers'][number];

export async function loadCores(url: string, fetchJson: Fetch): Promise<Cores> {
  return getJson(fetchJson, url, CoresSchema);
}

/** How far back lead-210 dates a core's mud from its top, at most ([Foucher et al.](foucher2021) 2021). */
const RECORD_YEARS = 150;

/** A core marked at the year shown, and the marker year it holds a peak of then, if any. */
export interface CoreMark {
  readonly core: Core;
  /** Its index in the file, to find it again when tapped. */
  readonly index: number;
  readonly point: { readonly latitude: number; readonly longitude: number };
  readonly peak: MarkerYear | null;
}

/** The year a core's top was laid down: when cored, else when its study was published. */
export function topYear(data: Cores, core: Core): number {
  return core.cored ?? data.papers[core.paper]?.year ?? 0;
}

/** Whether a core records `year`'s fallout: a depth for it, or the study saying it found it. */
export function holdsMarker(core: Core, year: MarkerYear): boolean {
  return core.peaks[year] !== undefined || core.events.some((event) => String(event) === year);
}

/**
 * The cores whose mud could hold `year` (a calendar year, CE): those cored within RECORD_YEARS
 * after it, and not before it. In a marker year, those that record its fallout say so.
 */
export function coresAt(data: Cores, year: number): readonly CoreMark[] {
  const marker = MARKER_YEARS.find((each) => String(year) === each) ?? null;
  const marks: CoreMark[] = [];
  data.cores.forEach((core, index) => {
    const top = topYear(data, core);
    if (year > top || year < top - RECORD_YEARS) return;
    marks.push({
      core,
      index,
      point: { latitude: core.latitude, longitude: core.longitude },
      peak: marker !== null && holdsMarker(core, marker) ? marker : null,
    });
  });
  return marks;
}

/** What each marker year's caesium-137 came from. */
export const MARKER_NAMES: Readonly<Record<MarkerYear, string>> = {
  '1954': 'the first fallout of the bomb tests',
  '1963': 'the peak of the bomb tests',
  '1986': 'Chernobyl',
  '2011': 'Fukushima',
};

/** What the Layers panel says about the cores marked in `year`. */
export function coresText(marks: readonly CoreMark[], year: number): string {
  if (marks.length === 0)
    return `No core here reaches back to ${String(year)}: lead-210 dates only the last 100 to 150 years of mud.`;
  const count = marks.length.toLocaleString('en');
  const said = `${count} sediment ${marks.length === 1 ? 'core holds' : 'cores hold'} mud laid down in ${String(year)}, dated by lead-210 and caesium-137.`;
  const peak = marks.find((mark) => mark.peak !== null)?.peak ?? null;
  if (peak === null) return said;
  const held = marks.filter((mark) => mark.peak !== null).length.toLocaleString('en');
  return `${said} In ${held} of them, the caesium-137 of ${MARKER_NAMES[peak]} marks this year.`;
}
