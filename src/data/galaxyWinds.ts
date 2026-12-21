/**
 * Smethurst et al. (2021), doi:10.1093/mnras/stab2340. Table 1 gives the authors'
 * nicknames, SDSS identifiers, sky positions in degrees and redshifts. Table 2 gives
 * maximum outflow speed and projected radial extent, each with its quoted uncertainty.
 */
export const WIND_IDS = ['padma', 'neville', 'theodore', 'harry'] as const;
export type WindId = (typeof WIND_IDS)[number];

export interface GalaxyWind {
  readonly name: string;
  readonly sdss: string;
  readonly ra: number;
  readonly dec: number;
  readonly redshift: number;
  readonly speedKmS: number;
  readonly speedErrorKmS: number;
  readonly reachKpc: number;
  readonly reachErrorKpc: number;
}

export const WINDS: Readonly<Record<WindId, GalaxyWind>> = {
  padma: {
    name: 'Padma',
    sdss: 'J1012+1017',
    ra: 153.161,
    dec: 10.289,
    redshift: 0.07,
    speedKmS: 1710,
    speedErrorKmS: 6,
    reachKpc: 2.4,
    reachErrorKpc: 0.4,
  },
  neville: {
    name: 'Neville',
    sdss: 'J1034+3938',
    ra: 158.661,
    dec: 39.641,
    redshift: 0.043,
    speedKmS: 1316,
    speedErrorKmS: 29,
    reachKpc: 2.1,
    reachErrorKpc: 0.3,
  },
  theodore: {
    name: 'Theodore',
    sdss: 'J1314+4218',
    ra: 198.715,
    dec: 42.305,
    redshift: 0.073,
    speedKmS: 675,
    speedErrorKmS: 18,
    reachKpc: 1.3,
    reachErrorKpc: 0.4,
  },
  harry: {
    name: 'Harry',
    sdss: 'J0813+5422',
    ra: 123.35,
    dec: 54.377,
    redshift: 0.043,
    speedKmS: 836,
    speedErrorKmS: 28,
    reachKpc: 0.6,
    reachErrorKpc: 0.3,
  },
};
