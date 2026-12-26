import { PRESENT_YEAR } from '../time/present';
import { layer } from './layer';

/** The lights people leave on at night, a map for each year (#2081). */
export const nightLights = layer({
  id: 'nightLights',
  label: 'Night lights',
  summary: 'The lights we leave on at night, seen from space each year since 1992.',
  about:
    'The whole Earth as at night, with the lights satellites saw over each year: the brighter, the whiter ([Li et al. 2020](harmonizedNightLights)). They are towns, roads and ports, and the flames of oil and gas fields. In 1992 about 1.2 million km² was brightly lit; in 2024, three times as much. Two kinds of satellite took the pictures, one until 2013 and one since, so a jump from one year to the next can be theirs. Compare years that are far apart.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'Lights at night from 1992 to 2024.',
  // The maps end in 2024: from then to today the lights stay as they were.
  covers: { years: [1992, PRESENT_YEAR] },
  // A street lamp, its light falling from it.
  icon: [
    'M6 21V8a4 4 0 0 1 8 0',
    'M10.5 11.5a3.5 3.5 0 0 1 7 0z',
    'M11 15l-1 3',
    'M14 15v3',
    'M17 15l1 3',
    'M4 21h4',
  ],
  why: 'nightLights',
});
