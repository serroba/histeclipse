/** Global warming levels above 1850–1900 in the AR6 Chapter 4 maps. */
export const WARMING_LEVELS = [1.5, 2, 3, 4] as const;

export type WarmingLevel = (typeof WARMING_LEVELS)[number];
export type WarmingVariable = 'temperature' | 'precipitation';
