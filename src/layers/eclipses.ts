import { layer } from './layer';

/** Eclipses (#634): the year's in the bar, and the one picked: the Moon's shadow and path, where the eclipsed Moon is up, the scrubber and the card. `lunar` and `solar` in older links read as this. */
export const eclipses = layer({
  id: 'eclipses',
  label: 'Eclipses',
  summary: 'The year’s eclipses, and the Moon’s shadow for the one you pick.',
  about:
    'The year’s eclipses in the bar, the famous ones and the records. For one picked: the Moon’s shadow and path on Earth, or where the eclipsed Moon was up, with its scrubber and card.',
  spans: ['years'],
  scales: ['surface', 'local'],
  reach: 'In the years.',
  // The Sun eaten into by the Moon: a crescent, its rays still showing.
  icon: [
    'M15.6 7.2A6 6 0 1 0 15.6 16.8A6 6 0 0 1 15.6 7.2z M12 2.5v1.5 M12 20v1.5 M2.5 12H4',
    'M5.3 5.3l1 1 M6.3 17.7l-1 1',
  ],
  why: 'eclipses',
});
