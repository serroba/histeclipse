/**
 * The card Sagittarius A* close up opens: what is seen, the stars going round the black hole on
 * the orbits measured for them, with steps to pause them, to see them again from the start, and
 * to go back.
 *
 * Pure: no DOM.
 */

import type { MarkerCardContent } from '../../ui/markerCard';

/** Where the card's steps go. */
export interface CentreGoes {
  /** Back to where the orbits are best seen. */
  readonly closer: () => void;
  /** Pause the stars, or play them on. */
  readonly play: () => void;
  /** Leave the black hole, back to Earth. */
  readonly leave: () => void;
}

export function centreCard(go: CentreGoes, playing: boolean): MarkerCardContent {
  return {
    title: 'The stars round Sagittarius A*',
    facts: [
      [
        'What',
        'The 40 stars whose orbits round the black hole have been measured, each on its orbit, moving a year a second from the date shown: S2 goes round in 16 seconds.',
      ],
      [
        'The black hole',
        'Drawn to scale at the middle: a black ball 0.08 AU, 12.6 million km, in radius, its horizon; round it its shadow and a ring of bent light, as the Event Horizon Telescope saw. Zoom in to see it: from the orbits it is far too small.',
      ],
      [
        'How fast',
        'S2 comes within 120 AU of it, 18 billion km, at some 7,700 km/s, about 2.5% of the speed of light. Blue-white stars are young and hot, orange ones old and cool.',
      ],
      [
        'How we know',
        'Their places on the sky and speeds along the line of sight, followed for 25 years with ESO’s telescopes in Chile, fitted with an orbit each round one point of 4.28 million Suns, 8.32 kiloparsecs away.',
      ],
    ],
    links: [
      {
        label: 'The orbits: Gillessen and others (2017)',
        href: 'https://doi.org/10.3847/1538-4357/aa5c41',
      },
    ],
    note: 'The orbits are Kepler’s ellipses, as the paper fits them. Relativity turns S2’s a little each time round, too little to see here. Seen from Earth’s side each orbit is as measured on the sky; which side of it is nearer us follows the usual reading of the paper’s elements.',
    related: [
      {
        label: playing ? 'Pause the stars' : 'Play the stars',
        explain: playing ? 'Hold them where they are' : 'A year a second again',
        run: go.play,
      },
      {
        label: 'Stand back to see the orbits',
        explain: '5,000 AU out, from Earth’s side',
        run: go.closer,
      },
      { label: 'Back to Earth', explain: 'Leave the black hole', run: go.leave },
    ],
  };
}
