import { layer } from './layer';

/**
 * The heliosphere's edges (#1329): the termination shock and the heliopause, where the two
 * Voyagers crossed them.
 */
export const heliosphere = layer({
  id: 'heliosphere',
  label: 'Heliosphere',
  summary: 'The edges of the Sun’s wind, where the two Voyagers crossed them.',
  about:
    'The termination shock, where the Sun’s wind is slowed below the speed of sound, and the heliopause, where it ends and interstellar space begins: each marked where Voyager 1 and Voyager 2 crossed it (2004 to 2018), and drawn as a faint shell on the side the interstellar wind comes from; their shape elsewhere is not known. A tap on a crossing for its card.',
  spans: ['years'],
  scales: ['solar'],
  reach:
    'In the years: the crossings are those of 2004 to 2018; the edges are drawn where the Voyagers met them, at any moment, though they move in and out with the Sun’s cycle.',
  // The Sun in its bubble, blunt where it meets the wind between the stars, trailing behind.
  icon: [
    'M21 5h-9a7 7 0 0 0 0 14h9 M11 10.2a1.8 1.8 0 1 0 0 3.6a1.8 1.8 0 1 0 0-3.6z',
    'M2 8h1.5M1.5 12H3M2 16h1.5',
  ],
  why: 'heliosphere',
});
