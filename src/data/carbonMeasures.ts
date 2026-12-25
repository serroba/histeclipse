/** What the Carbon budget can colour the countries by (#535): their CO₂ in a year, or the warming they caused. */
export const CARBON_MEASURES = ['emitted', 'warming'] as const;
export type CarbonMeasure = (typeof CARBON_MEASURES)[number];
