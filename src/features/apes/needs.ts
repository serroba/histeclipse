/** What the apes before Homo ask of the app, front and body alike (#1786). */
export const NEEDS = ['cards', 'deepTime'] as const;
export type ApesNeeds = (typeof NEEDS)[number];
