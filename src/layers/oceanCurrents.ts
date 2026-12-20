import { layer } from './layer';

/** The ocean's currents each month, drawn drifting as Windy draws the wind (#927). */
export const oceanCurrents = layer({
  id: 'oceanCurrents',
  label: 'Ocean currents',
  summary: 'The ocean’s currents each month, drawn as drifting streaks.',
  about:
    'The ocean’s currents each month since 1940, near the surface or at 1,500 m, drawn as streaks drifting with the water (IAP): the AMOC’s warm water north in the Gulf Stream, and its cold water south along the deep western boundary.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'From January 1940 to December 2021, a month at a time; after that, the last year’s.',
  covers: { years: [1940, 2021] },
  // Streams of water, flowing.
  icon: ['M3 9c5-3 10-3 15 0 M15.5 5.8L18 9l-3.8.8 M3 16c5-3 10-3 15 0 M15.5 12.8L18 16l-3.8.8'],
  why: 'oceanCurrents',
});
