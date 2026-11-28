/**
 * Contracts of the natural-forcing files (`public/data/natural-forcing/`, #1320): the Sun's
 * output and the volcanoes' veil, written by the pipeline's `natural-forcing` and `volcanic-aod`
 * commands. The site serves them and does not read them yet, so these schemas are their first
 * statement of shape: `dataContracts.test.ts` holds the served files to them and publishes them.
 */

import * as v from 'valibot';

import { HEADER } from '../header';

const integer = v.pipe(v.number(), v.integer());
const finite = v.pipe(v.number(), v.finite());
const text = v.pipe(v.string(), v.minLength(1));
const link = v.pipe(v.string(), v.url());

/** Columns of one length: a row is the same place in each. */
function sameLength(columns: readonly (readonly unknown[])[]): boolean {
  return columns.every((column) => column.length === columns[0]?.length);
}

/** Total solar irradiance a year, as CMIP6 prescribes it. */
export const SolarCmip6Schema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  source: link,
  page: link,
  /** What `tsi` is in. */
  unit: v.literal('W/m²'),
  what: text,
  /** The year of the first value; one value a year after it. */
  firstYear: integer,
  tsi: v.pipe(v.array(finite), v.minLength(1)),
});

/** Total solar irradiance and the solar modulation potential through the Holocene. */
export const SolarHoloceneSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    source: link,
    paper: link,
    /** What `tsi`, a difference from `reference`, and `tsiSigma` are in. */
    unit: v.literal('W/m²'),
    what: text,
    /** What `tsi` is a difference from: the PMOD composite at the 1986 solar minimum, W/m². */
    reference: finite,
    /** The years each value averages. */
    window: v.pipe(integer, v.minValue(1)),
    /** Astronomical years (0 is 1 BCE). */
    year: v.array(integer),
    tsi: v.array(finite),
    tsiSigma: v.array(finite),
    /** The solar modulation potential, MV, and its one sigma. */
    phi: v.array(finite),
    phiSigma: v.array(finite),
  }),
  v.check(
    (file) => sameLength([file.year, file.tsi, file.tsiSigma, file.phi, file.phiSigma]),
    'every column should be as long as the years',
  ),
);

/** Stratospheric aerosol optical depth a year, for the globe and by band of latitude. */
export const VolcanicAodSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    source: link,
    paper: link,
    /** Optical depth has no unit. */
    unit: v.literal(''),
    /** The wavelength the depth is at, nm. */
    wavelength: v.pipe(integer, v.minValue(1)),
    what: text,
    /** The year of the first value; one value a year after it. */
    firstYear: integer,
    global: v.array(v.pipe(finite, v.minValue(0))),
    bands: v.array(
      v.strictObject({
        name: v.picklist(['north', 'tropics', 'south']),
        /** The band's edges, degrees of latitude. */
        south: finite,
        north: finite,
        aod: v.array(v.pipe(finite, v.minValue(0))),
      }),
    ),
  }),
  v.check(
    (file) => sameLength([file.global, ...file.bands.map((band) => band.aod)]),
    'every band should be as long as the global series',
  ),
);

/** The eruptions of the last 2,500 years as the ice cores record them. */
export const VolcanicEruptionsSchema = v.pipe(
  v.strictObject({
    schemaVersion: v.literal(1),
    ...HEADER,
    source: link,
    paper: link,
    /** What `sulfur` and `sigma` are in. */
    unit: v.literal('Tg S'),
    what: text,
    /** Astronomical years (0 is 1 BCE). */
    year: v.array(integer),
    month: v.array(v.pipe(integer, v.minValue(1), v.maxValue(12))),
    day: v.array(v.pipe(integer, v.minValue(1), v.maxValue(31))),
    latitude: v.array(v.pipe(finite, v.minValue(-90), v.maxValue(90))),
    /** Sulfur put into the stratosphere, and its one sigma. */
    sulfur: v.array(v.pipe(finite, v.minValue(0))),
    sigma: v.array(v.pipe(finite, v.minValue(0))),
    /** The volcano, where it is known. */
    location: v.array(v.nullable(text)),
    /** Rows whose two year columns in the source disagree: both years are kept. */
    yearMismatches: v.array(v.strictObject({ iso: integer, listed: integer, location: text })),
  }),
  v.check(
    (file) =>
      sameLength([
        file.year,
        file.month,
        file.day,
        file.latitude,
        file.sulfur,
        file.sigma,
        file.location,
      ]),
    'every column should be as long as the years',
  ),
);
