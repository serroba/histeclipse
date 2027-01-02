/** What the snowball layer asks of the app, front and body alike (#220). */
export const NEEDS = ['cards', 'camera', 'timeline', 'ownTime'] as const;
export type SnowballNeeds = (typeof NEEDS)[number];
