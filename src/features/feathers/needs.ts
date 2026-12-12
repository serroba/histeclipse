/** What the feathered animals ask of the app, front and body alike (#1575). */
export const NEEDS = ['cards', 'deepTime'] as const;
export type FeathersNeeds = (typeof NEEDS)[number];
