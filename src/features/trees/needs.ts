/** What the trees ask of the app, front and body alike (#1602). */
export const NEEDS = ['cards', 'deepTime'] as const;
export type TreesNeeds = (typeof NEEDS)[number];
