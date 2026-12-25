/**
 * What the halo round the Earth may carry (#2184): the world's fossil CO₂, by fuel, or one of six
 * more of the Great Acceleration's curves that run on to 2100 along the emissions paths. Their
 * ids, as a link's `halo` names them, and their names; loaded with the site, so nothing else.
 *
 * Pure.
 */

export const HALO_CURVES = [
  'co2',
  'population',
  'urban',
  'gdp',
  'ch4',
  'n2o',
  'acidification',
] as const;

export type HaloCurveId = (typeof HALO_CURVES)[number];

export const HALO_NAMES: Readonly<Record<HaloCurveId, string>> = {
  co2: 'Fossil CO₂',
  population: 'People',
  urban: 'City dwellers',
  gdp: 'World GDP',
  ch4: 'Methane',
  n2o: 'Nitrous oxide',
  acidification: 'Ocean acidity',
};
