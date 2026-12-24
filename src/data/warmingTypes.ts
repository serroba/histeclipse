/** Global warming levels above 1850–1900 in the AR6 Chapter 4 maps. */
export const WARMING_LEVELS = [1.5, 2, 3, 4] as const;

export type WarmingLevel = (typeof WARMING_LEVELS)[number];
export type WarmingVariable = 'temperature' | 'precipitation';

/** The five illustrative emissions scenarios in AR6 Working Group I. */
export const SCENARIOS = ['SSP1-1.9', 'SSP1-2.6', 'SSP2-4.5', 'SSP3-7.0', 'SSP5-8.5'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

/** Each scenario by the emissions it follows, as AR6 names them (WGI Box SPM.1). */
export const SCENARIO_LABELS: Readonly<Record<ScenarioId, string>> = {
  'SSP1-1.9': 'Very low',
  'SSP1-2.6': 'Low',
  'SSP2-4.5': 'Intermediate',
  'SSP3-7.0': 'High',
  'SSP5-8.5': 'Very high',
};

/**
 * Each path's colour, red, green and blue from 0 to 1: cool for the low paths, warm for the high.
 * The same on the halo and on the years' strips, so a path is one colour wherever it is drawn.
 */
export const PATH_TINT: Readonly<Record<ScenarioId, readonly [number, number, number]>> = {
  'SSP1-1.9': [0.43, 0.91, 0.78],
  'SSP1-2.6': [0.76, 0.9, 0.52],
  'SSP2-4.5': [1, 0.9, 0.55],
  'SSP3-7.0': [1, 0.64, 0.36],
  'SSP5-8.5': [1, 0.38, 0.55],
};

/** A path's colour as CSS. */
export function pathColour(id: ScenarioId): string {
  const [red, green, blue] = PATH_TINT[id].map((part) => Math.round(part * 255));
  return `rgb(${String(red)} ${String(green)} ${String(blue)})`;
}
