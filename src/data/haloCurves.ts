/**
 * What the halo round the Earth may carry (#2184): the world's fossil CO₂, by fuel; what the gases
 * and aerosols do to the climate, by cause (#2062); or one of six more of the Great Acceleration's
 * curves. All run on to 2100 along the emissions paths. Their ids, as a link's `halo` names them, and their names; loaded with the site, so nothing else.
 *
 * Pure.
 */

export const HALO_CURVES = [
  'co2',
  'forcing',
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
  forcing: 'Gases and aerosols',
  population: 'People',
  urban: 'City dwellers',
  gdp: 'World GDP',
  ch4: 'Methane',
  n2o: 'Nitrous oxide',
  acidification: 'Ocean acidity',
};
