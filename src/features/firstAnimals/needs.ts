/** What First animals asks of the app, front and body alike (#1757). */
export const NEEDS = ['cards', 'deepTime'] as const;
export type FirstAnimalsNeeds = (typeof NEEDS)[number];
