import { PRESENT_YEAR } from '../time/present';
import { layer } from './layer';

/** How much haze, smoke and dust hangs in the air, each year since 2003 (#507). */
export const haze = layer({
  id: 'haze',
  label: 'Haze and dust',
  summary:
    'How hazy the air is with dust, smoke and pollution (aerosols), and how that is changing.',
  about:
    'Tiny particles in the air, which scientists call aerosols: desert dust, sea salt, smoke and pollution together. They come from a model of the air kept to what satellites measured ([CAMS global reanalysis](camsEac4Monthly)). “Average” shows where the air is haziest. “Since 2003” shows where it has grown clearer or hazier. “Year by year” shows each year, so that big fires stand out. The maps count the whole depth of the air, so they do not tell how clean the air is to breathe. A strip under the years’ slider draws the two figures that the planetary boundary for aerosols is measured by.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'Each year from 2003 to 2025, over the whole Earth.',
  // The record ends in 2025: from then to today it stays as it was.
  covers: { years: [2003, PRESENT_YEAR] },
  boundary: 'aerosols',
  // The sun, low behind bands of haze.
  icon: [
    'M7 11.5a5 5 0 0 1 10 0',
    'M12 2.5v1.5',
    'M4.8 5.3l1.1 1.1',
    'M19.2 5.3l-1.1 1.1',
    'M3 14.5h18',
    'M5.5 18h13',
    'M8.5 21.5h7',
  ],
  why: 'haze',
});
