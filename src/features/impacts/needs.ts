import type { FeatureContext } from '../feature';

/** What the impact craters ask of the app. */
export const NEEDS = ['cards', 'camera', 'timeline', 'deepTime', 'strikes', 'ownTime'] as const;
export type ImpactsContext = FeatureContext<(typeof NEEDS)[number]>;
