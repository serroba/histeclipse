/** The two plant foods the Fertiliser layer maps, one at a time (#2081): a link's `nutrient`. */
export const NUTRIENTS = ['nitrogen', 'phosphorus'] as const;
export type Nutrient = (typeof NUTRIENTS)[number];
