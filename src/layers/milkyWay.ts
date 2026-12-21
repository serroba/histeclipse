import { layer } from './layer';

/**
 * The Sun's place in the Milky Way, beside the globe: the spiral arms fitted to masers'
 * parallaxes, the long bar, and the Sun some 26,600 light-years from the centre.
 */
export const milkyWay = layer({
  id: 'milkyWay',
  label: 'The Milky Way',
  summary: 'Where the Sun is in our Galaxy, seen face on.',
  about:
    'Our Galaxy seen face on beside the globe: its spiral arms where the parallaxes of young stars trace them, the long bar across the centre, Sagittarius A* at the middle, and the Sun some 26,600 light-years out, in the Local arm. In deep time, the Sun’s orbit and where on it the Sun was then. Tap an arm for its name. Choose Black hole winds to see how far the gas Dr Becky Smethurst traced in four other galaxies would reach across ours.',
  spans: ['years', 'ice', 'all', 'eons'],
  scales: ['galaxy'],
  reach:
    'The Galaxy as it is today; its arms beyond the centre are not mapped. In deep time, where the Sun was on a steady circle round the centre, back to its birth 4.6 billion years ago; where the arms were then is not known.',
  // A spiral round a centre, a dot for the Sun out on it.
  icon: [
    'M12 12m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0',
    'M12 10.5c-4 0-6 3-4.5 5.5s7 2.5 9-1s0-9-5-10s-9 3-8.5 7',
    'M19 6.5h.01',
  ],
  why: 'milkyWay',
});
