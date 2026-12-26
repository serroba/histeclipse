import { PRESENT_YEAR } from '../time/present';
import { layer } from './layer';

/** The world's dams, each from the year it was built, and the room behind them (#2081). */
export const dams = layer({
  id: 'dams',
  label: 'Dams',
  summary: 'The world’s dams as they were built, and how much water they can hold back.',
  about:
    'Each light is a dam from the year it was built, wider for more room for water behind it ([Lehner et al. 2024](globalDamWatch)). The largest and best known have names: pick one for its river, height and use. A strip under the years’ slider draws the room behind them all since 1750. Over half of the dams listed have no known year; most are small, and they show paler, from the list’s end in 2023. Dams are the main reason that only 37% of rivers longer than 1,000 km still flow freely from end to end ([Grill et al. 2019](grill2019)).',
  spans: ['years'],
  scales: ['surface'],
  reach: 'Dams by the year they were built, to 2023; the room behind them all from 1750.',
  // The list ends in 2023: from then to today the dams stay as they were.
  covers: { years: [1750, PRESENT_YEAR] },
  // A dam from the side, the water high behind it and low past it.
  icon: [
    'M10 5h3l4 14h-7z',
    'M2 8c1.3-1.2 2.7-1.2 4 0s2.7 1.2 4 0',
    'M2 13c1.3-1.2 2.7-1.2 4 0s2.7 1.2 4 0',
    'M18 18h4',
  ],
  boundary: 'freshwater',
  why: 'dams',
});
