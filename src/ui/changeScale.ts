/**
 * The Temperature legend's colours for a change: from today's map, uncoloured in the middle, and
 * a past warm period's own, grey there. Both match the globe's shader (globe/temperatureShader.ts).
 */

/** A scale's colours, each at its temperature, °C. */
export type Stops = readonly (readonly [number, string])[];

/** The change from today, °C, matching the shader: blue colder, red warmer, uncoloured near today. */
export const CHANGE_STOPS: Stops = [
  [-20, '#313695'],
  [-10, '#4575b4'],
  [-4, '#74add1'],
  [-1, '#abd9e9'],
  // Uncoloured: within about a degree of today the globe keeps its land's own colours.
  [0, 'transparent'],
  [1, '#fee090'],
  [2, '#fdae61'],
  [4, '#d73027'],
  [10, '#a50026'],
];

export const CHANGE_KEY: readonly { readonly celsius: number; readonly label: string }[] = [
  { celsius: -20, label: 'under an ice age’s cold' },
  { celsius: -10, label: 'much colder' },
  { celsius: -4, label: 'colder' },
  { celsius: 0, label: 'as today: not coloured' },
  { celsius: 4, label: 'warmer' },
  { celsius: 10, label: 'much warmer' },
];

/** A map that is itself a change (#533) covers the globe, so no change has a grey of its own. */
export const GIVEN_STOPS: Stops = CHANGE_STOPS.map(([celsius, colour]) => [
  celsius,
  celsius === 0 ? '#a8a298' : colour,
]);

export const GIVEN_KEY: typeof CHANGE_KEY = CHANGE_KEY.map(({ celsius, label }) => ({
  celsius,
  label: celsius === 0 ? 'little or no change' : label,
}));
