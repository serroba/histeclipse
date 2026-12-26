import { PRESENT_YEAR } from '../time/present';
import { layer } from './layer';

/** Where the land has lost or gained water, weighed from space each year since 2003 (#506). */
export const landWater = layer({
  id: 'landWater',
  label: 'Land water',
  summary: 'Where the land has lost or gained water since 2003, weighed from space.',
  about:
    'All the water on and under the land: snow, ice, rivers, lakes, soil and groundwater together. Two satellites flying one behind the other feel its pull, and so weigh it ([COST-G GravIS](costgTws)). “Since 2003” shows where it has fallen or risen year after year. “Year by year” shows how much each region held against its average, so that droughts and wet years stand out. The maps tell regions apart, not towns, and cannot say which kind of water changed. A strip under the years’ slider draws the total for all land but Greenland and Antarctica.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'Each year from 2003 to 2025 but 2017 and 2018, without Greenland and Antarctica.',
  // The record ends in 2025: from then to today it stays as it was.
  covers: { years: [2003, PRESENT_YEAR] },
  // A drop over the ground, with water in it.
  icon: [
    'M12 2.5c2.6 3.2 4 5.3 4 7.4a4 4 0 0 1-8 0c0-2.1 1.4-4.2 4-7.4z',
    'M3 17h18',
    'M5 21c1.2-1 2.3-1 3.5 0s2.3 1 3.5 0 2.3-1 3.5 0 2.3 1 3.5 0',
  ],
  why: 'landWater',
});
