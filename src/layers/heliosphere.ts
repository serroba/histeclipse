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
  reach:
    'In the years: the crossings are those of 2004 to 2018; the edges are drawn where the Voyagers met them, at any moment, though they move in and out with the Sun’s cycle.',
  // The Sun, and two shells about it.
  icon: ['M12 12h.01', 'M7 15a5.5 5.5 0 0 1 10 0', 'M3.5 17a9.5 9.5 0 0 1 17 0'],
  why: 'heliosphere',
});
