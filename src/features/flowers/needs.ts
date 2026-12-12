/** What the flowers ask of the app, front and body alike (#1599). */
export const NEEDS = ['cards', 'deepTime'] as const;
export type FlowersNeeds = (typeof NEEDS)[number];
