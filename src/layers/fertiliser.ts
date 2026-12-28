import { PRESENT_YEAR } from '../time/present';
import { layer } from './layer';

/** The nitrogen and the phosphorus spread on the world's fields, a map for each year (#2081). */
export const fertiliser = layer({
  id: 'fertiliser',
  label: 'Fertiliser',
  summary: 'How much fertiliser goes on the world’s fields, each year since 1961.',
  about:
    'How much nitrogen, or phosphorus, farms put on each hectare of their fields, paler for more ([Lu & Tian 2017](luTian2017)). In 1961 some of the heaviest use was in the Netherlands, Belgium and Japan; by 2013 it was in China and Egypt. A strip under the years’ slider draws the world’s total to 2024. What crops do not take up washes into rivers and lakes and on to the sea, where it can feed blooms that use up the oxygen in the water ([Diaz & Rosenberg 2008](diaz2008)).',
  spans: ['years'],
  scales: ['surface'],
  reach: 'Maps from 1961 to 2013; the world’s total to 2024.',
  // The maps end in 2013: from then to today they stay as they were, and the total goes on.
  covers: { years: [1961, PRESENT_YEAR] },
  // A sack with a seedling on it.
  icon: [
    'M7 3h10l-1.5 3.5C18 9 19 12 19 15c0 4-2 6-7 6s-7-2-7-6c0-3 1-6 3.5-8.5z',
    'M12 18v-6',
    'M12 14c-2.5 0-3.5-1.3-3.5-3.2c2.3 0 3.5 1.2 3.5 3.2z',
    'M12 13c2.5 0 3.5-1.3 3.5-3.2c-2.3 0-3.5 1.2-3.5 3.2z',
  ],
  boundary: 'nutrients',
  why: 'fertiliser',
});
