/**
 * One contract for each data file (#1320). The app's valibot schemas are the single statement of
 * every file's shape; here each is published as JSON Schema under `public/schemas/`, served with
 * the site, so the pipeline and a reader outside the app are held to the same statement.
 *
 * The published files are written by this test (`UPDATE_CONTRACTS=1 pnpm exec vitest run
 * src/dataContracts.test.ts`) and compared with the schemas on every other run, so a schema
 * cannot change without its published contract changing in the same pull request. The entry
 * files without one yet are listed in `data/contractless.json`, which only shrinks.
 *
 * JSON Schema cannot say everything valibot can: a rule across fields (two lists of one length)
 * and "finite" are left out of the published contract, and still checked by the app.
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { toJsonSchema } from '@valibot/to-json-schema';
import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import { servedCatalogue } from '../vite.catalog.ts';
import { IndexSchema as EclipseIndexSchema } from './data/catalog';
import contractless from './data/contractless.json' with { type: 'json' };
import { PicturesSchema } from './data/pictures';
import { IceAgeSchema as IceAgeGenomesSchema } from './data/iceAgeGenomes';
import { AdmixtureSchema } from './data/humanAdmixture';
import { ClaimsSchema } from './data/humanClaims';
import { GenomesSchema } from './data/humanGenomes';
import { RoutesSchema } from './data/humanRoutes';
import { SpeciesSchema } from './data/humanSpecies';
import { ExtinctionSitesSchema } from './data/extinctions';
import { FossilsSchema } from './data/fossils';
import { SpreadSchema as LifeSpreadSchema } from './features/life/lifeSpread';
import { RocksSchema } from './data/rocks';
import { VolcanoesSchema, DetailsSchema as VolcanoDetailsSchema } from './data/volcanoes';
import { PolaritySchema } from './data/polarity';
import { MotionSchema as PlateMotionSchema } from './data/plateMotion';
import { DipoleSchema } from './data/dipoleMoment';
import { EruptionsSchema } from './data/eruptions';
import { RadiocarbonSchema } from './data/radiocarbon';
import { FamousEclipsesSchema } from './data/famousEclipses';
import { BoundariesSchema as PlanetaryBoundariesSchema } from './data/planetaryBoundaries';
import { TreeOfLifeSchema } from './data/treeOfLife';
import { WaysSchema as WaysOfLifeSchema } from './data/waysOfLife';
import { HipStarsSchema } from './data/skyCultures';
import { TimeZonesSchema } from './data/timezones';
import { BabylonTableSchema } from './time/babylonian';
import { ChineseTableSchema } from './time/chinese';
import { TableSchema as DeltaTSchema } from './time/deltaT';

interface Contract {
  /** Names the published file: `schemas/<id>.schema.json`. */
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly schema: v.GenericSchema;
  /** The served files it holds, by their path under `data/`. */
  readonly files: readonly string[];
}

const CONTRACTS: readonly Contract[] = [
  {
    id: 'calendar-babylon',
    title: 'Babylonian months',
    description:
      'The first day of each Babylonian month, as a Julian Day Number, and its length: one ' +
      'character of `lengths` a month, "0" for 29 days and "1" for 30. `uncertain` lists the ' +
      'months, counted from 0, whose first crescent was a close call.',
    schema: BabylonTableSchema,
    files: ['calendars/babylon.json'],
  },
  {
    id: 'calendar-chinese',
    title: 'Chinese years and months',
    description:
      'One row a year from `firstYear`: the Julian Day Number of its first day, its month ' +
      'lengths as bits (1 for 30 days, the first month in the lowest bit), and the place of ' +
      'its leap month (1 to 13), or 0.',
    schema: ChineseTableSchema,
    files: ['calendars/chinese.json'],
  },
  {
    id: 'delta-t',
    title: 'ΔT (TT − UT)',
    description:
      'ΔT in seconds at Julian epoch years from `startYear`, every `stepYears`, with its ' +
      'approximate one-sigma uncertainty in seconds. The two lists have one length.',
    schema: DeltaTSchema,
    files: ['delta-t.json'],
  },
  {
    id: 'eclipse-index',
    title: 'Index of an eclipse catalogue',
    description:
      'What a catalogue of solar or lunar eclipses was computed from, the years it covers, ' +
      'and its files: one a century, named by its first year.',
    schema: EclipseIndexSchema,
    files: ['lunar/index.json', 'solar/index.json'],
  },
  {
    id: 'hip-stars',
    title: 'Hipparcos stars of the sky cultures',
    description:
      'The stars the sky cultures’ figures use, as columns of one length in Hipparcos ' +
      'order: positions and proper motions at J2000, parallax and magnitude, in the units ' +
      'the file states.',
    schema: HipStarsSchema,
    files: ['hip-stars.json'],
  },
  {
    id: 'pictures',
    title: 'Pictures for the cards',
    description:
      'For each Wikipedia title, its page and, where its lead picture is on Wikimedia ' +
      'Commons, that picture with its author and licence.',
    schema: PicturesSchema,
    files: ['fossil-pictures.json', 'humans/pictures.json', 'impact-pictures.json'],
  },
  {
    id: 'timezones',
    title: 'Where each time zone is',
    description: 'A place for every zone and alias of the tz database: latitude and longitude.',
    schema: TimeZonesSchema,
    files: ['timezones.json'],
  },
  {
    id: 'humans-ice-age-genomes',
    title: 'Ice-age people in the Allen Ancient DNA Resource',
    description:
      'The people older than the Holocene whose DNA the Allen Ancient DNA Resource lists, gathered by place: each place with its position, its span in thousands of years ago and its people.',
    schema: IceAgeGenomesSchema,
    files: ['humans/aadr-ice-age.json'],
  },
  {
    id: 'humans-admixture',
    title: 'Interbreeding among human groups',
    description:
      'Each episode of mixing that DNA shows among Neanderthals, Denisovans and our species: when, how much, the competing estimates side by side and the evidence for and against, each with its paper; and what living people carry from it. Ages are thousands of years ago.',
    schema: AdmixtureSchema,
    files: ['humans/admixture.json'],
  },
  {
    id: 'humans-claims',
    title: 'Dated finds of Homo sapiens and its relatives',
    description:
      'Each find as its source reports it: its species, place (rounded to 0.1°), age range in thousands of years ago, the claim and its paper. Competing claims share a question.',
    schema: ClaimsSchema,
    files: ['humans/claims.json'],
  },
  {
    id: 'humans-genomes',
    title: 'Ancient DNA of archaic and early modern humans',
    description:
      'Each individual, or each cave’s sediments: what was read, how deeply, what it showed, its paper and where the data can be had. Ages are thousands of years ago.',
    schema: GenomesSchema,
    files: ['humans/genomes.json'],
  },
  {
    id: 'humans-routes',
    title: 'Routes people are argued to have taken',
    description:
      'Each route as one study argues it, drawn approximately: points are longitude then latitude, ages are thousands of years ago. Competing routes share a question.',
    schema: RoutesSchema,
    files: ['humans/routes.json'],
  },
  {
    id: 'humans-species',
    title: 'The Homo species',
    description:
      'For each species: when it lived (thousands of years ago), facts about its span, range, body, tools and DNA, each with its paper, and what is argued over, every side attributed.',
    schema: SpeciesSchema,
    files: ['humans/species.json'],
  },
  {
    id: 'extinctions',
    title: 'Places of the great extinctions',
    description:
      'Where each great extinction was caused, or is held or argued to have been, and where it is dated; each place with its position every 5 million years back on the PALEOMAP reconstruction.',
    schema: ExtinctionSitesSchema,
    files: ['extinctions.json'],
  },
  {
    id: 'life-spread',
    title: 'Where DNA says lineages arose and spread',
    description:
      'For a lineage, each study’s telling apart: the moments it states (millions of years ago), each in a sentence of our own, with the land it happened in and the lands reached, each as latitude then longitude where the land lay then on the PALEOMAP reconstruction.',
    schema: LifeSpreadSchema,
    files: ['life-stories/spread.json'],
  },
  {
    id: 'fossils',
    title: 'Where groups of animals lived',
    description:
      'Fossil occurrences from the Paleobiology Database, counted by 5-million-year step and 5° cell, each at its place at that age on the PALEOMAP reconstruction.',
    schema: FossilsSchema,
    files: ['fossils.json'],
  },
  {
    id: 'rocks',
    title: 'Rocks at Earth’s surface and their ages',
    description:
      'Each unit of Macrostrat’s world geologic map: its outline, name, rock type, best age range in millions of years and colour.',
    schema: RocksSchema,
    files: ['rocks.json'],
  },
  {
    id: 'volcanoes',
    title: 'Volcanoes of the Holocene and their eruptions',
    description:
      'Each volcano of the Global Volcanism Program with its dated eruptions. Years are astronomical (0 is 1 BCE).',
    schema: VolcanoesSchema,
    files: ['volcanoes.json'],
  },
  {
    id: 'volcano-details',
    title: 'Volcano summaries and photos',
    description:
      'For the cards: each volcano’s geological summary and photo, with the photo’s credit.',
    schema: VolcanoDetailsSchema,
    files: ['volcano-details.json'],
  },
  {
    id: 'polarity',
    title: 'Reversals of Earth’s magnetic field',
    description:
      'The geomagnetic polarity time scale of GTS 2020 over the last 83 million years. Today’s field is normal; each boundary, oldest last, swaps it.',
    schema: PolaritySchema,
    files: ['polarity.json'],
  },
  {
    id: 'plates-motion',
    title: 'How far the main plates have moved through the ice ages',
    description:
      'A point on each plate carried back every 50,000 years over 2.6 million: its distance in kilometres and bearing in degrees from then to today.',
    schema: PlateMotionSchema,
    files: ['plates-motion.json'],
  },
  {
    id: 'dipole',
    title: 'Strength of Earth’s magnetic dipole',
    description:
      'The dipole moment of the GGF100k model every 50 years over the last 55,000 years.',
    schema: DipoleSchema,
    files: ['dipole.json'],
  },
  {
    id: 'eruptions',
    title: 'Eruptions of the Holocene in the ice cores',
    description:
      'HolVol v1.0, 9500 BCE to 1900 CE: each eruption’s year, the sulfur it put into the stratosphere in Tg S with its uncertainty, and its latitude where known.',
    schema: EruptionsSchema,
    files: ['eruptions.json'],
  },
  {
    id: 'radiocarbon',
    title: 'Radiocarbon calibration curves',
    description:
      'IntCal20 and SHCal20: a row for each calendar age (cal BP, years before 1950) with the radiocarbon age of the air then and its one-sigma error.',
    schema: RadiocarbonSchema,
    files: ['radiocarbon.json'],
  },
  {
    id: 'famous-eclipses',
    title: 'Well-known eclipses',
    description:
      'A hand-kept list of eclipses, each tied to a historical source. Dates are of greatest eclipse in Universal Time, in astronomical years (−762 is 763 BCE).',
    schema: FamousEclipsesSchema,
    files: ['famous-eclipses.json'],
  },
  {
    id: 'planetary-boundaries',
    title: 'The nine Planetary Boundaries',
    description:
      'Each boundary’s control variables with the values of two assessments, the Planetary Health Check 2026 and Richardson et al. (2023).',
    schema: PlanetaryBoundariesSchema,
    files: ['planetary-boundaries.json'],
  },
  {
    id: 'tree-of-life',
    title: 'The tree of life, trimmed',
    description:
      'Open Tree of Life’s synthetic tree and taxonomy, trimmed to what the site shows: the backbone down to orders, the fossil genera and their groups, and our species with its closest relatives.',
    schema: TreeOfLifeSchema,
    files: ['tree-of-life.json'],
  },
  {
    id: 'ways-of-life',
    title: 'How people lived over the last 10,000 years',
    description:
      'ArchaeoGLOBE’s regions with the archaeologists’ consensus on how widespread each way of life was at ten moments, from none (0) to widespread (3).',
    schema: WaysOfLifeSchema,
    files: ['ways-of-life.json'],
  },
];

const ROOT = process.cwd();
const PUBLISHED = join(ROOT, 'public', 'schemas');
const UPDATE = process.env['UPDATE_CONTRACTS'] === '1';

/** The contract as it is published: what the schema says, under its title. */
function published(contract: Contract): string {
  const { $schema, ...shape } = toJsonSchema(contract.schema, {
    errorMode: 'ignore',
    typeMode: 'input',
  });
  const whole = { $schema, title: contract.title, description: contract.description, ...shape };
  return `${JSON.stringify(whole, null, 2)}\n`;
}

function addressOf(contract: Contract): string {
  return join(PUBLISHED, `${contract.id}.schema.json`);
}

/** Each describing file the site serves, by its path under `data/`. */
const described = servedCatalogue(ROOT).datasets.flatMap((dataset) =>
  dataset.parts.map((part) =>
    dataset.path.endsWith('/') ? `${dataset.id}/${part.file}` : part.file,
  ),
);

const held = CONTRACTS.flatMap((contract) =>
  contract.files.map((file) => [file, contract] as const),
);

describe('the contracts of the served data', () => {
  it.each(CONTRACTS)('$id is published as its schema states it', (contract) => {
    if (UPDATE) {
      mkdirSync(PUBLISHED, { recursive: true });
      writeFileSync(addressOf(contract), published(contract));
    }
    expect(existsSync(addressOf(contract)), 'run with UPDATE_CONTRACTS=1 to publish it').toBe(true);
    expect(readFileSync(addressOf(contract), 'utf8')).toBe(published(contract));
  });

  // What the pipeline's tests and the catalogue read: which contract holds which file.
  it('publishes the list of them, each with the files it holds', () => {
    const list = {
      schemaVersion: 1,
      about:
        'The contracts of the data this site serves: each a JSON Schema beside this file, ' +
        'with the files under data/ that it holds. Written from the app’s own schemas.',
      contracts: [...CONTRACTS]
        .sort((a, b) => (a.id < b.id ? -1 : 1))
        .map(({ id, title, files }) => ({ id, title, schema: `${id}.schema.json`, files })),
    };
    const text = `${JSON.stringify(list, null, 2)}\n`;
    if (UPDATE) writeFileSync(join(PUBLISHED, 'index.json'), text);
    expect(readFileSync(join(PUBLISHED, 'index.json'), 'utf8')).toBe(text);
  });

  it('publishes nothing but them', () => {
    const names = ['index.json', ...CONTRACTS.map((contract) => `${contract.id}.schema.json`)];
    expect(readdirSync(PUBLISHED).sort()).toEqual([...names].sort());
  });

  it.each(held)('%s keeps its contract', (file, contract) => {
    const read: unknown = JSON.parse(readFileSync(join(ROOT, 'public', 'data', file), 'utf8'));
    expect(v.safeParse(contract.schema, read).issues).toBeUndefined();
  });

  it('holds each file to one contract', () => {
    const files = held.map(([file]) => file);
    expect(new Set(files).size).toBe(files.length);
  });

  it('lists exactly the files still without one', () => {
    const contracted = new Set(held.map(([file]) => file));
    const without = described.filter((file) => !contracted.has(file));
    expect(without.sort()).toEqual([...contractless].sort());
  });
});
