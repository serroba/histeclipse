/** What Flight, four times asks of the app, front and body alike (#1763). */
export const NEEDS = ['cards', 'deepTime'] as const;
export type FlightNeeds = (typeof NEEDS)[number];
