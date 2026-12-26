/**
 * What the halo round the Earth may carry (#2184): the world's fossil CO₂, by fuel; the weight of
 * what people take from the land and the ground each year, and of everything they have made, against
 * all living things (#2080); what the gases and aerosols do to the climate, by cause (#2062); or one
 * of six more of the Great Acceleration's curves. All but the second and the third run on to 2100
 * along the emissions paths. Their ids, as a link's `halo` names them, and their names; loaded with
 * the site, so nothing else.
 *
 * Pure.
 */

export const HALO_CURVES = [
  'co2',
  'taken',
  'made',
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
  taken: 'All we take',
  made: 'All we’ve made',
  forcing: 'Gases and aerosols',
  population: 'People',
  urban: 'City dwellers',
  gdp: 'World GDP',
  ch4: 'Methane',
  n2o: 'Nitrous oxide',
  acidification: 'Ocean acidity',
};
