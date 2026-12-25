/**
 * Coal, oil and gas taken out of the ground, by country (#2072, #2074), written by the pipeline's
 * `fuel-dug` command: who dug it up, where `extraction/fossil-co2.json` says who burned it. Two
 * files, because their terms, units and sources differ: from 1980 (`extraction/fuel-dug.json`, US
 * EIA, public domain), as amounts and the energy in them; and from 1900 to 1979
 * (`extraction/fuel-dug-before-1980.json`, [Etemad & Luciani](etemadLuciani1991), CC BY-SA 3.0), as energy alone. The
 * sources do not value a fuel's energy alike, so a step between the files is the change of
 * source: each file's `note` gives its size.
 *
 * A state that is no more stands at the place of the country `placedAt` names. Since 1980 the
 * borders are each year's own. Before, they are mixed, and to 1916 Bohemia's coal is in both
 * Austria's list and Czechoslovakia's, and twice in the world's: that file's `note` says how much.
 */

import * as v from 'valibot';

import { column } from '../util/column';
import { HEADER } from './header';

const integer = v.pipe(v.number(), v.integer());
const text = v.pipe(v.string(), v.minLength(1));
const amount = v.pipe(v.number(), v.finite(), v.minValue(0));
/** One value a year; null where the source gives none, or a nought that may mean not known. */
const yearly = v.pipe(v.array(v.nullable(amount)), v.minLength(1));
const code = v.pipe(v.string(), v.regex(/^[A-Z]{3}$/));

const named = {
  /** ISO 3166-1 alpha-3, or 3166-3's for a state that is no more; KSV for Kosovo. */
  code,
  name: text,
  /** Where its name goes on a map, latitude and longitude in degrees (Natural Earth). */
  at: v.tuple([
    column('latitude', v.pipe(v.number(), v.minValue(-90), v.maxValue(90))),
    column('longitude', v.pipe(v.number(), v.minValue(-180), v.maxValue(180))),
  ]),
  /** For a state that is no more: the country whose place it stands at. */
  placedAt: v.optional(code),
};

interface Fuelled {
  readonly coal?: unknown;
  readonly oil?: unknown;
  readonly gas?: unknown;
}
const dugSome = ({ coal, oil, gas }: Fuelled): boolean =>
  coal !== undefined || oil !== undefined || gas !== undefined;
const NONE = 'a country listed dug some coal, oil or gas';

/** A list's ends are years with some, so its first and last are not null or nought. */
const endsWithSome = (list: readonly (number | null)[]): boolean =>
  (list[0] ?? 0) > 0 && (list.at(-1) ?? 0) > 0;
const ENDS = 'a list runs from the first year with some to the last';

const DugSchema = v.pipe(
  v.strictObject({
    /** The first year it dug some; the lists start there. */
    from: integer,
    /** Million tonnes of coal, million barrels of oil or billion cubic metres of gas a year. */
    amount: yearly,
    /** The energy in it, petajoules a year. */
    energy: yearly,
    /** The years its oil was worked out from tonnes, because the source gives no barrels. */
    fromTonnes: v.optional(v.pipe(v.array(integer), v.minLength(1))),
  }),
  v.check((dug) => dug.amount.length === dug.energy.length, 'an energy for every amount'),
  v.check((dug) => endsWithSome(dug.amount), ENDS),
);

const worldDug = v.strictObject({ amount: yearly, energy: yearly });

/** From 1980. The file's contract, published by `dataContracts.test.ts` (#1320). */
export const FuelDugSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.strictObject({
    coal: v.literal('million tonnes/yr'),
    oil: v.literal('million barrels/yr'),
    gas: v.literal('billion cubic metres/yr'),
    energy: v.literal('PJ/yr'),
  }),
  /** How the two files meet and, in the older one, whose borders overlap and which years may be slips. */
  note: text,
  /** The first and last years of the world's lists. */
  first: v.literal(1980),
  last: integer,
  /** The world's, as the source gives it: its countries sum to within 2% of it. */
  world: v.strictObject({ coal: worldDug, oil: worldDug, gas: worldDug }),
  /** Countries that dug some, the most energy over all the years first. */
  countries: v.array(
    v.pipe(
      v.strictObject({
        ...named,
        coal: v.optional(DugSchema),
        oil: v.optional(DugSchema),
        gas: v.optional(DugSchema),
      }),
      v.check((country) => dugSome(country), NONE),
    ),
  ),
});

const EnergySchema = v.pipe(
  v.strictObject({
    /** The first year it dug some; the list starts there. */
    from: integer,
    /** The energy in it, petajoules a year. */
    energy: yearly,
  }),
  v.check((dug) => endsWithSome(dug.energy), ENDS),
);

/** From 1900 to 1979. The file's contract, published by `dataContracts.test.ts` (#1320). */
export const FuelDugBefore1980Schema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  licence: v.literal('CC BY-SA 3.0'),
  units: v.literal('PJ/yr'),
  /** How the two files meet and, in the older one, whose borders overlap and which years may be slips. */
  note: text,
  first: v.literal(1900),
  last: v.literal(1979),
  world: v.strictObject({ coal: yearly, oil: yearly, gas: yearly }),
  /** Countries that dug some, the most energy over all the years first. */
  countries: v.array(
    v.pipe(
      v.strictObject({
        ...named,
        coal: v.optional(EnergySchema),
        oil: v.optional(EnergySchema),
        gas: v.optional(EnergySchema),
      }),
      v.check((country) => dugSome(country), NONE),
    ),
  ),
});
