/** What the four-limbed animals ask of the app, front and body alike (#1728). */
export const NEEDS = ['cards', 'deepTime'] as const;
export type TetrapodsNeeds = (typeof NEEDS)[number];
