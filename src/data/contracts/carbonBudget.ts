/**
 * Contracts of the carbon-budget files (`public/data/carbon-budget/`, #1320): the global budget
 * year by year, and each country's emissions and the warming they caused. The site serves them
 * and does not read them yet, so these schemas are their first statement of shape:
 * `dataContracts.test.ts` holds the served files to them and publishes them.
 */

import * as v from 'valibot';

import { HEADER } from '../header';
import { column } from '../../util/column';

const integer = v.pipe(v.number(), v.integer());
const finite = v.pipe(v.number(), v.finite());
const text = v.pipe(v.string(), v.minLength(1));
const link = v.pipe(v.string(), v.url());
const gtc = v.pipe(finite, v.gtValue(0));

/** A term of the budget in a year; null where the source has no value for it. */
const term = v.nullable(finite);

/** The global carbon budget: one positional row a year from `first`, named by `columns`. */
export const GlobalBudgetSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: link,
  /** What a row's values are in. */
  unit: v.literal('GtC/yr'),
  /** What a tonne of carbon weighs as carbon dioxide. */
  co2PerC: gtc,
  /** The names of a row's values, in order. */
  columns: v.tuple([
    v.literal('fossil'),
    v.literal('landUse'),
    v.literal('atmosphere'),
    v.literal('ocean'),
    v.literal('land'),
    v.literal('cement'),
    v.literal('imbalance'),
  ]),
  /** The year from which every term of the budget is given. */
  budgetFrom: integer,
  /** Each term's one sigma: a share of its value, or GtC a year (for the air, from a year on). */
  sigma: v.strictObject({
    fossil: v.strictObject({ relative: gtc }),
    landUse: v.strictObject({ gtc }),
    atmosphere: v.strictObject({ gtc, from: integer }),
    ocean: v.strictObject({ gtc }),
    land: v.strictObject({ gtc }),
  }),
  /** The years whose values are the source's projection, not yet measured. */
  projected: v.array(integer),
  /** The year of the first row; one row a year after it. */
  first: integer,
  rows: v.array(
    v.tuple([
      column('fossil', term),
      column('landUse', term),
      column('atmosphere', term),
      column('ocean', term),
      column('land', term),
      column('cement', term),
      column('imbalance', term),
    ]),
  ),
});

const code = v.pipe(v.string(), v.regex(/^[A-Z0-9]+$/));

/**
 * A country's or a group's series: one list of yearly values for each name in `series`; null in
 * a year the source has no value for.
 */
const place = v.strictObject({ name: text, values: v.array(v.array(term)) });

type Places = Readonly<
  Record<string, { readonly values: readonly (readonly (number | null)[])[] }>
>;

/** Every place has a list for each series, and every list as many years as the first one. */
function aligned(
  file: { readonly series: readonly unknown[] } & Readonly<
    Record<'countries' | 'others' | 'groups', Places>
  >,
): boolean {
  const all = [file.countries, file.others, file.groups].flatMap((places) => Object.values(places));
  const years = all[0]?.values[0]?.length;
  return all.every(
    (each) =>
      each.values.length === file.series.length &&
      each.values.every((list) => list.length === years),
  );
}

const PLACES = {
  /** By ISO 3166-1 alpha-3 code. */
  countries: v.record(code, place),
  /** The source's other codes, kept apart. */
  others: v.record(code, place),
  /** The source's groupings of countries, and the world. */
  groups: v.record(code, place),
} as const;

/** Each country's emissions of carbon dioxide, methane and nitrous oxide, year by year. */
export const NationalEmissionsSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    source: link,
    /** The names of a place's lists of values, in order, and what each is in. */
    series: v.array(text),
    units: v.array(text),
    /** The year of each list's first value; one value a year after it. */
    first: integer,
    ...PLACES,
  }),
  v.check(
    (file) => file.units.length === file.series.length && aligned(file),
    'every place should have a list for each series, all of one length',
  ),
);

/** The warming each country's emissions have caused, year by year. */
export const NationalWarmingSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    source: link,
    unit: v.literal('°C'),
    /** The names of a place's lists of values, in order. */
    series: v.array(text),
    /** The year emissions are counted from. */
    since: integer,
    method: text,
    /** The year of each list's first value; one value a year after it. */
    first: integer,
    ...PLACES,
  }),
  v.check(
    (file) => aligned(file),
    'every place should have a list for each series, all of one length',
  ),
);
