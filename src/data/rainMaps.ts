/**
 * The maps of Rain, drought and heat (#530) a reader can pick, as a link names them: yearly rain
 * by two records, the year's wettest and hottest day, and drought.
 */

export const RAIN_MAPS = [
  'gpcc-1951',
  'gpcc-1980',
  'gpcp-1980',
  'wettest',
  'hottest',
  'drought',
] as const;
export type RainMapId = (typeof RAIN_MAPS)[number];
