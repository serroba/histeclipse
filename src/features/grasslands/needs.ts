/** What the grasslands ask of the app, front and body alike (#1781). */
export const NEEDS = ['cards', 'deepTime'] as const;
export type GrasslandsNeeds = (typeof NEEDS)[number];
