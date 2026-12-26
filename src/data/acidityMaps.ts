/**
 * What a map of the sea's acidity can show, one at a time (#504): a link's `acidity`. The change
 * since the 1980s is the first, as it is what the years add up to.
 */
export const ACIDITY_MAPS = ['change', 'ph', 'aragonite'] as const;
export type AcidityMap = (typeof ACIDITY_MAPS)[number];
