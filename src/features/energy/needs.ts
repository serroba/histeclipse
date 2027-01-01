export const NEEDS = ['stateBorders', 'evenLight', 'yearsTrack', 'camera'] as const;
export type EnergyNeeds = (typeof NEEDS)[number];
