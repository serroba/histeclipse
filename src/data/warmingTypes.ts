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
 * Any two tell apart with red-green or blue-yellow colour blindness, and each reads as text on
 * the dark page: warmingTypes.test.ts measures them, so change them there and here together.
 */
export const PATH_TINT: Readonly<Record<ScenarioId, readonly [number, number, number]>> = {
  'SSP1-1.9': [0.24, 0.86, 0.83],
  'SSP1-2.6': [0.36, 0.55, 1],
  'SSP2-4.5': [1, 0.94, 0.6],
  'SSP3-7.0': [0.95, 0.6, 0.24],
  'SSP5-8.5': [0.95, 0.22, 0.5],
};

/** A path's colour as CSS. */
export function pathColour(id: ScenarioId): string {
  const [red, green, blue] = PATH_TINT[id].map((part) => Math.round(part * 255));
  return `rgb(${String(red)} ${String(green)} ${String(blue)})`;
}
