/** What the dinosaurs ask of the app, front and body alike (#1767). */
export const NEEDS = ['cards', 'deepTime'] as const;
export type DinosaursNeeds = (typeof NEEDS)[number];
