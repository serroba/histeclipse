/** What the reef builders ask of the app, front and body alike (#1770). */
export const NEEDS = ['cards', 'deepTime'] as const;
export type ReefsNeeds = (typeof NEEDS)[number];
