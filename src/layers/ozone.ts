import { layer } from './layer';

/** The Antarctic ozone hole each spring since 1979, and the gases that made it (#722). */
export const ozone = layer({
  id: 'ozone',
  label: 'The ozone hole',
  summary: 'The ozone layer, and the hole over Antarctica.',
  about:
    'Ozone over the whole Earth each October, the Antarctic hole an opening in it (MSR-2 reanalysis, Copernicus); from 2003 the ozone layer in 3D, day by day from July to December (CAMS reanalysis, Copernicus); with the hole’s area each spring (NASA Ozone Watch) and the gases that made it (NOAA) beside the globe.',
  spans: ['years'],
  scales: ['surface'],
  reach:
    'Each October from 1970 to 2025, none for 1977 and 1978, with gaps before 1979; the hole’s area from 1979, the gases from 1992.',
  covers: { years: [1970, 2025], gaps: [1977, 1978] },
  // A globe, its equator, and the hole over its southern pole (#722).
  icon: [
    'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M3 11h18',
    'M8.5 16.5a3.5 1.6 0 1 0 7 0a3.5 1.6 0 1 0-7 0z',
  ],
  boundary: 'ozone',
  why: 'ozone',
});
