/** What Back to the water asks of the app, front and body alike (#1753). */
export const NEEDS = ['cards', 'deepTime'] as const;
export type SeaReturnsNeeds = (typeof NEEDS)[number];
