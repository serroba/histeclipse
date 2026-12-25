import { layer } from './layer';

/** The ice sheets, glaciers, sea ice, snow and permafrost, as measured since 1966 (#529). */
export const frozen = layer({
  id: 'frozen',
  label: 'Ice and snow',
  summary: 'How much ice, snow and frozen ground there is, year by year since 1966.',
  about:
    'Ice and snow since 1966, charted beside the globe: the mass of the ice sheets and the glaciers, sea ice at each pole, snow on the north’s land, and permafrost. On the globe, the ice each region’s glaciers lost, the frozen ground, and the boreholes that take its temperature.',
  spans: ['years'],
  scales: ['surface'],
  reach:
    'Snow from 1966, the ice sheets from 1971, sea ice from 1979, permafrost from 1997, glaciers from 2000; to 2023–2026.',
  covers: { years: [1966, 2026] },
  // A snowflake.
  icon: [
    'M12 3v18 M4.2 7.5l15.6 9 M19.8 7.5l-15.6 9',
    'M9.5 4.5L12 7l2.5-2.5 M9.5 19.5L12 17l2.5 2.5',
  ],
  why: 'frozen',
});
