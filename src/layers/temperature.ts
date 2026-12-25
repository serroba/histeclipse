import { layer } from './layer';

/**
 * In deep time the surface coloured by temperature; on the ice ages too, from land maps 2,000
 * years apart (#457). Over the years, global temperature under the slider: the ice ages' chart
 * cut to the years shown; and the globe by measured maps, then projected ones (#2181).
 */
export const temperature = layer({
  id: 'temperature',
  label: 'Temperature',
  summary: 'The surface coloured by its temperature.',
  about:
    'The surface coloured by its temperature, model by model, with the global mean charted source by source over 540 million years; over the years, measured since 1851 and projected past today, with global temperature under the slider.',
  spans: ['ice', 'all', 'eons', 'years'],
  scales: ['surface'],
  reach:
    'Maps every 5 million years back 540 million years; on the ice ages, every 2,000 years; over the years, measured maps of 5-year means from 1851, and past today projected ones by level of warming.',
  covers: { oldestMa: 540 },
  // A thermometer.
  icon: ['M10 4a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z', 'M12 9v7'],
  why: 'temperature',
});
