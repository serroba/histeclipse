/** What the volcanoes ask of the app, front and body alike (#220). */
export const NEEDS = ['cards', 'camera', 'timeline', 'radiocarbon', 'datingCard'] as const;
export type VolcanoesNeeds = (typeof NEEDS)[number];
