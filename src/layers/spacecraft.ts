import { PRESENT_YEAR } from '../time/present';
import { layer } from './layer';

/** Every craft sent beyond Earth orbit, flying as the time plays (#350). */
export const spacecraft = layer({
  id: 'spacecraft',
  label: 'Spacecraft',
  summary: 'Every craft sent beyond Earth orbit, and where it was.',
  about:
    'Every craft sent beyond Earth orbit since 1959, where it was at the moment shown, flying as the time plays; a tap on its name for its story.',
  spans: ['years'],
  scales: ['surface', 'local', 'solar'],
  reach: 'In the years, from Luna 1 in January 1959 to today.',
  covers: { years: [1959, PRESENT_YEAR] },
  // A probe: its body, its solar panels either side, and its dish.
  icon: [
    'M9.5 9.5h5v5h-5z M2.5 10h5v4h-5z M16.5 10h5v4h-5z M7.5 12h2M14.5 12h2 M12 9.5V7',
    'M9.5 4.5a2.5 2.5 0 0 0 5 0',
  ],
  why: 'spacecraft',
});
