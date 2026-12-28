import { PRESENT_YEAR } from '../time/present';
import { layer } from './layer';

/** How much of the land was cropped and grazed, from 10,000 BCE to today (#503). */
export const farmland = layer({
  id: 'farmland',
  label: 'Farmland',
  summary: 'How crops and grazing animals spread over the land, from 10,000 BCE to today.',
  about:
    'How much of each place was cropland and how much was grazed, as far back as 10,000 BCE ([HYDE 3.3](hyde33)). Press play to watch farming spread. This is a reconstruction, not a measurement: before 1960 it is worked out from how many people are thought to have lived in each place and how much land each of them needed, so the further back, the rougher it is.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'All land but Antarctica, from 10,000 BCE to 2023.',
  // The record ends in 2023: from then to today it stays as it was.
  covers: { years: [-9999, PRESENT_YEAR] },
  boundary: 'land',
  // An ear of wheat.
  icon: [
    'M12 21V8',
    'M12 8c-2-2-2-4 0-6 2 2 2 4 0 6',
    'M12 13c-3 0-5-1.5-5-4.5 3 0 5 1.5 5 4.5',
    'M12 13c3 0 5-1.5 5-4.5-3 0-5 1.5-5 4.5',
    'M12 18c-3 0-5-1.5-5-4.5 3 0 5 1.5 5 4.5',
    'M12 18c3 0 5-1.5 5-4.5-3 0-5 1.5-5 4.5',
  ],
  why: 'farmland',
});
