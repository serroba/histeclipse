import { layer } from './layer';

/**
 * Comets by apparition (#1329): the ten best-known periodic comets at each return JPL has an
 * orbit for (Halley's back to 240 BCE), and the great comets seen once.
 */
export const comets = layer({
  id: 'comets',
  label: 'Comets',
  summary: 'Halley’s and other famous comets, each where it was at each return.',
  about:
    'Ten periodic comets at each return JPL has an orbit for (Halley’s thirty, back to 240 BCE; Encke’s since 1786) and their returns to come, to 2200, with fourteen great comets seen once, from Tycho’s of 1577 to Tsuchinshan–ATLAS in 2024; each named, its tail drawn pointing away from the Sun, a tap on a name for its card.',
  spans: ['years'],
  scales: ['solar'],
  // In with the asteroids, and out past the Kuiper belt; opened out at Saturn.
  follows: { range: [1_000, 30_000, 3_750_000, 10_000_000], open: 300_000 },
  reach:
    'In the years: a comet near each return JPL has an orbit for, half a lap either side (a decade for one seen once); none between, where its place is not known.',
  // A nucleus, its tail streaming away.
  icon: ['M6.5 17.5a2 2 0 1 0 0-.01', 'M8 16l11-9', 'M8.5 18.5l11-6', 'M7 14.5l8-10'],
  why: 'comets',
});
