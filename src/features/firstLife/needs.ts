/** What First life asks of the app, front and body alike (#1765). */
export const NEEDS = ['cards', 'deepTime'] as const;
export type FirstLifeNeeds = (typeof NEEDS)[number];
