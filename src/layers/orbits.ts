import { layer } from './layer';

/**
 * The orbits of Earth and the planets, seen from far out or from the Sun or a planet. Out among
 * the planets the zoom draws them, faintly, to read the places by; the rail's button hides them
 * (#2245).
 */
export const orbits = layer({
  id: 'orbits',
  label: 'Planets’ orbits',
  summary: 'The paths of Earth, the other planets and Pluto around the Sun.',
  about:
    'The paths of Earth and the seven other planets around the Sun, Mercury to Neptune, and of Pluto, drawn when the view is far out or on the Sun or a planet.',
  spans: ['years'],
  scales: ['local', 'solar'],
  // In past the Moon's orbit, whole by the inner planets', out past the Kuiper belt.
  follows: { range: [3_000, 30_000, 8_000_000, 10_000_000], open: 300_000 },
  reach: 'In the years, seen from far out.',
  // A tilted orbit round the Sun, a planet on it.
  icon: [
    'M3.84 15.8a9 4 -25 1 0 16.32-7.6a9 4 -25 1 0-16.32 7.6z',
    'M12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z',
    'M20.16 6.8a1.4 1.4 0 1 0 0 2.8a1.4 1.4 0 1 0 0-2.8z',
  ],
  why: 'orbits',
});
