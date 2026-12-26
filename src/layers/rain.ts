import { layer } from './layer';

/** Where rain, drought and the year's extreme days have changed (#530). */
export const rain = layer({
  id: 'rain',
  label: 'Rain, drought and heat',
  summary: 'Where it has grown wetter, drier or hotter since the 1950s.',
  about:
    'Where the land has grown wetter or drier, one map at a time: yearly rain and snow by two records that do not always agree (GPCC, GPCP), the wettest and the hottest day of the year (HadEX3), and drought (SPEI). Faded where the trend is not clear, with the years behind each map in a chart.',
  spans: ['years'],
  scales: ['surface'],
  reach:
    'Trends since 1951 or 1980, to 2018, 2023 or 2024 by the record; the charts from 1891, 1901 or 1951.',
  // A cloud, its rain on one side, and cracked ground under the other.
  icon: [
    'M7 13a3.5 3.5 0 0 1 0-7a5 5 0 0 1 9.5 1a3 3 0 0 1 0.5 6z',
    'M8 15.5l-1 2.5 M11.5 15.5l-1 2.5',
    'M3 21h18 M15 21l1.5-2.5l2 1l1-2.5',
  ],
  why: 'rain',
});
