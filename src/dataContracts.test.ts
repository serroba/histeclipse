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

  it('publishes nothing but them', () => {
    const names = CONTRACTS.map((contract) => `${contract.id}.schema.json`);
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
