/**
 * What the world has built and still uses, by weight (#2072, #2080), written by the pipeline's
 * `material-stocks` command. Three files:
 *
 * - `extraction/material-stocks.json`: buildings, roads, machines and goods in use, 1900 to 2016,
 *   by use and by material, with what was added and retired each year and the sand and gravel in
 *   them ([Wiedenhofer et al. 2024](matStocks), a model's estimates, CC BY 4.0).
 * - `extraction/material-stocks-by-country.json`: the same model's stock in each country.
 * - `extraction/human-made-mass.json`: the weight of all human-made things against that of all
 *   living ones ([Elhacham et al. 2020](anthropogenicMass), MIT), which cross around 2020, give or take
 *   six years.
 *
 * The first and the last weigh much the same things and do not agree: each one's `note` says by
 * how much. Show both. 1 Gt is a billion tonnes; 1 Mt is a million.
 */

import * as v from 'valibot';

import { column } from '../util/column';
import { HEADER } from './header';

const integer = v.pipe(v.number(), v.integer());
const text = v.pipe(v.string(), v.minLength(1));
const weight = v.pipe(v.number(), v.finite(), v.minValue(0));

const FIRST = 1900;
const LAST = 2016;
const PROJECTED_TO = 2037;

/** One value a year, from 1900 to 2016. */
const yearly = v.pipe(v.array(weight), v.length(LAST - FIRST + 1));

const byMaterial = v.strictObject({
  /** Concrete, sand and gravel, bricks, asphalt and glass. */
  minerals: yearly,
  metals: yearly,
  /** Wood and paper. */
  biomass: yearly,
  /** Plastics and bitumen. */
  fossil: yearly,
});

const sandIn = v.strictObject({
  concrete: yearly,
  asphalt: yearly,
  /** Under roads and buildings, and not bound in anything. */
  loose: yearly,
  /** Broken concrete, brick and asphalt used in place of gravel. */
  rubble: yearly,
});

/** The world's. The file's contract, published by `dataContracts.test.ts` (#1320). */
export const MaterialStocksSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.strictObject({
    stock: v.literal('Gt'),
    added: v.literal('Gt/yr'),
    retired: v.literal('Gt/yr'),
  }),
  /** How far this and human-made-mass.json are apart. */
  note: text,
  /** The first and last years of every list. */
  first: v.literal(FIRST),
  last: v.literal(LAST),
  /** All that is in use at the end of each year. */
  total: yearly,
  /** The same, by what it is for; the six sum to the total. */
  uses: v.strictObject({
    homes: yearly,
    otherBuildings: yearly,
    roads: yearly,
    /** Civil engineering other than roads. */
    otherWorks: yearly,
    /** Machines and vehicles. */
    machines: yearly,
    /** Furniture, paper, packaging and other things that do not last. */
    goods: yearly,
  }),
  /** The same, by what it is made of; the four sum to the total. */
  madeOf: byMaterial,
  /** What was put to use in the year. */
  added: byMaterial,
  /** What wore out or was knocked down in the year. */
  retired: byMaterial,
  /** The sand and gravel, which is most of `minerals`. */
  sand: v.strictObject({ stock: sandIn, added: sandIn, retired: sandIn }),
});

/** The countries'. The file's contract, published by `dataContracts.test.ts` (#1320). */
export const MaterialStocksByCountrySchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.strictObject({ stock: v.literal('Mt'), eachPerson: v.literal('t') }),
  /** How far to trust a country's figures, and whose borders they are for. */
  note: text,
  first: v.literal(FIRST),
  last: v.literal(LAST),
  /** The most in the last year first. */
  countries: v.array(
    v.strictObject({
      /** ISO 3166-1 alpha-3. */
      code: v.pipe(v.string(), v.regex(/^[A-Z]{3}$/)),
      name: text,
      /** Where its name goes on a map, latitude and longitude in degrees (Natural Earth). */
      at: v.tuple([
        column('latitude', v.pipe(v.number(), v.minValue(-90), v.maxValue(90))),
        column('longitude', v.pipe(v.number(), v.minValue(-180), v.maxValue(180))),
      ]),
      /** The tonnes in use for each person in 2016, where the study gives them. */
      eachPerson: v.optional(weight),
      buildings: yearly,
      /** Roads and other civil engineering. */
      infrastructure: yearly,
      machinesAndGoods: yearly,
      /** The metal in all three: a part of them, not to be added to them. */
      metals: yearly,
    }),
  ),
});

/** One value a year, from 1900 to 2037. */
const toProjection = v.pipe(v.array(weight), v.length(PROJECTED_TO - FIRST + 1));

const LivingSchema = v.pipe(
  v.strictObject({
    /** The years the lists below are for: each to 1990, then a few, then each projected one. */
    years: v.pipe(v.array(integer), v.minLength(1)),
    /** The first projected year, which has no `within`. */
    projectedFrom: integer,
    /** Without the water in it. */
    dry: v.strictObject({ mass: v.array(weight), within: v.array(weight) }),
    /** As it lives, water and all. */
    wet: v.strictObject({ mass: v.array(weight), within: v.array(weight) }),
  }),
  v.check(
    ({ years, dry, wet }) => dry.mass.length === years.length && wet.mass.length === years.length,
    'a mass for every year',
  ),
  v.check(({ years, projectedFrom, dry, wet }) => {
    const known = years.filter((year) => year < projectedFrom).length;
    return dry.within.length === known && wet.within.length === known;
  }, 'a standard deviation for every year that is not projected'),
);

/** Human-made mass and living things. The file's contract (#1320). */
export const HumanMadeMassSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  licence: v.literal('MIT'),
  units: v.literal('Gt'),
  /** The licence, which asks to go wherever the data goes. */
  notice: text,
  /** How far this and material-stocks.json are apart. */
  note: text,
  first: v.literal(FIRST),
  last: v.literal(PROJECTED_TO),
  /** The first year the authors project, by carrying on as things went. */
  projectedFrom: v.literal(LAST),
  /** All that people have made and still use, at the end of each year. */
  inUse: toProjection,
  /** The same, by what it is made of; the six sum to it. */
  madeOf: v.strictObject({
    concrete: toProjection,
    /** Sand, gravel and crushed stone that is not in concrete or asphalt. */
    aggregates: toProjection,
    bricks: toProjection,
    asphalt: toProjection,
    metals: toProjection,
    /** Wood, paper, glass and plastics. */
    other: toProjection,
  }),
  /** What has been thrown away or knocked down since 1900. Not in `inUse`. */
  waste: toProjection,
  /** All living things: plants, animals, microbes and all. */
  living: LivingSchema,
  /** When human-made things come to outweigh living ones, by what is counted. */
  crossings: v.array(
    v.strictObject({
      living: v.picklist(['dry', 'wet']),
      /** Whether `waste` counts as human-made mass. */
      withWaste: v.boolean(),
      /** The first year by whose end they do. */
      year: integer,
      /** One standard deviation, in years. */
      within: v.pipe(integer, v.minValue(1)),
    }),
  ),
});
