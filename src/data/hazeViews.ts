/**
 * The three ways the Haze and dust layer is shown (#507): how hazy the air is on average, how that
 * has changed since 2003, or the year shown.
 *
 * Apart from `haze.ts`, as the state and the links know them without the files.
 */

export const HAZE_VIEWS = ['average', 'change', 'years'] as const;
export type HazeView = (typeof HAZE_VIEWS)[number];
