export const WORLD_YEARS = { first: 1965, last: 2025 } as const;
const GENERATION_YEARS = { first: 1900, last: 2025 } as const;

export const WOOD_YEARS = { first: 1961, last: 2025 } as const;
export const FOOD_YEARS = { first: 1961, last: 2024 } as const;
export const LABOUR_YEARS = { first: 2005, last: 2024 } as const;
export const WORLD_SPANS = {
  world: WORLD_YEARS,
  electricity: GENERATION_YEARS,
  biomass: WOOD_YEARS,
  food: FOOD_YEARS,
  labour: LABOUR_YEARS,
};
export type WorldAccount = keyof typeof WORLD_SPANS;
