import { layer } from './layer';

/**
 * In deep time the surface coloured by temperature; on the ice ages too, from land maps 2,000
 * years apart (#457). Over the years, global temperature under the slider, the ice ages' chart
 * cut to the years shown; and from 1850 the globe coloured by the change since 1850–1900,
 * measured to today, then projected along the path on the bar (#2181).
 */
export const temperature = layer({
  id: 'temperature',
  label: 'Temperature',
  summary: 'The surface coloured by its temperature.',
  about:
    'The surface coloured by its temperature, model by model; over the years, by how much it has warmed, measured and then projected, with global temperature under the slider.',
  spans: ['ice', 'all', 'eons', 'years'],
  scales: ['surface'],
  reach:
    'Maps every 5 million years back 540 million years; on the ice ages, every 2,000 years; over the years, measured maps every 5 years from 1850, then projected maps by warming level to 2100.',
  covers: { oldestMa: 540 },
  // A thermometer.
  icon: ['M10 4a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z', 'M12 9v7'],
  why: 'temperature',
});
