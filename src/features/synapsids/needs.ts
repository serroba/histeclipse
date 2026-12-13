/** What the road to mammals asks of the app, front and body alike (#1759). */
export const NEEDS = ['cards', 'deepTime'] as const;
export type SynapsidsNeeds = (typeof NEEDS)[number];
