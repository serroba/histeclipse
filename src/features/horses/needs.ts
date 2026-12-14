/** What the horses ask of the app, front and body alike (#1772). */
export const NEEDS = ['cards', 'deepTime'] as const;
export type HorsesNeeds = (typeof NEEDS)[number];
