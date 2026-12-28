import { PRESENT_YEAR } from '../time/present';
import { layer } from './layer';

/** Where the water under the ground is dropping or rising, since 1950 and since 2000 (#2081). */
export const groundwater = layer({
  id: 'groundwater',
  label: 'Groundwater',
  summary: 'Where the water under the ground has dropped, and where it has come back.',
  about:
    'Water levels measured in wells ([Jasechko et al. 2024](jasechko2024)). “Since 2000” colours 1,693 aquifers, the bodies of rock and sand that hold the water, by how fast it dropped or rose from 2000 to 2022. “Year by year” goes back to 1950 and shows how high the water stood against 2000, where enough wells are shared: mostly North America, with some of Europe. From 2000 the water dropped by more than half a metre a year in one aquifer in eight, most often under dry farmland.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'Aquifers’ trends from 2000 to 2022; wells year by year from 1950.',
  // The wells end in 2022: from then to today they stay as they were.
  covers: { years: [1950, PRESENT_YEAR] },
  // A well down through the ground to the water.
  icon: [
    'M3 7h18',
    'M9 3h6v4',
    'M9 3v13',
    'M15 7v9',
    'M3 16c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0 3 1.2 4.5 0',
    'M3 20c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0 3 1.2 4.5 0',
  ],
  boundary: 'freshwater',
  why: 'groundwater',
});
