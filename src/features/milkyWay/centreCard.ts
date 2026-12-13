/**
 * The card Sagittarius A* close up opens: what is seen, the stars going round the black hole on
 * the orbits measured for them, and the light it bends; with steps to pause them, to lay the Event
 * Horizon Telescope's picture over it and see it as from Earth, to stand back, and to go back.
 *
 * Pure: no DOM.
 */

import type { MarkerCardContent } from '../../ui/markerCard';
import type { CardPictures } from '../../ui/pictureStrip';

/** Where the card's steps go. */
export interface CentreGoes {
  /** Back to where the orbits are best seen. */
  readonly closer: () => void;
  /** Close to the black hole, straight along the line of sight from Earth. */
  readonly fromEarth: () => void;
  /** Lay the telescope's picture over the black hole, or take it away. */
  readonly photo: () => void;
  /** Pause the stars, or play them on. */
  readonly play: () => void;
  /** Leave the black hole, back to Earth. */
  readonly leave: () => void;
}

/** What the card shows as it is: whether the stars are playing, the picture laid over; and the
 * black hole's pictures, the telescope's first, once had. */
export interface CentreShown {
  readonly playing: boolean;
  readonly withPhoto: boolean;
  readonly pictures?: CardPictures | undefined;
}

/** The picture laid over the black hole, as the card says it compares. */
const PICTURE: readonly [string, string] = [
  'The picture',
  'The Event Horizon Telescope’s, from 2017, laid over it as seen from Earth, at its own size on the sky: its ring 51.8 ± 2.3 microarcseconds across. The shadow drawn here, from the mass and distance the stars give, is 52.8: the two agree.',
];

export function centreCard(
  go: CentreGoes,
  { playing, withPhoto, pictures }: CentreShown,
): MarkerCardContent {
  return {
    ...(pictures === undefined ? {} : { pictures }),
    title: 'The stars round Sagittarius A*',
    facts: [
      [
        'What',
        'The 40 stars whose orbits round the black hole have been measured, each on its orbit, moving a year a second from the date shown: S2 goes round in 16 seconds.',
      ],
      [
        'The black hole',
        'Drawn to scale at the middle, by the light it bends: each ray is followed past it, so the stars and orbits behind it are seen bent into arcs and rings. Light passing within 2.6 times its horizon’s radius, 0.22 AU, falls in: its black shadow, ringed with light. Zoom in to see it: from the orbits it is far too small.',
      ],
      ...(withPhoto ? [PICTURE] : []),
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
      {
        label: 'The picture: Event Horizon Telescope Collaboration (2022)',
        href: 'https://doi.org/10.3847/2041-8213/ac6674',
      },
    ],
    note: `The orbits are Kepler’s ellipses, as the paper fits them. Relativity turns S2’s a little each time round, too little to see here. Seen from Earth’s side each orbit is as measured on the sky; which side of it is nearer us follows the usual reading of the paper’s elements. The light is bent as by a black hole that does not spin; Sagittarius A* likely spins, which would flatten one side of its shadow a little. Its ring is drawn as a glow: the hot gas that makes it is not modelled.${withPhoto ? ' Picture: EHT Collaboration, via ESO, CC BY 4.0.' : ''}`,
    related: [
      {
        label: playing ? 'Pause the stars' : 'Play the stars',
        explain: playing ? 'Hold them where they are' : 'A year a second again',
        run: go.play,
      },
      withPhoto
        ? { label: 'Take the picture away', explain: 'The model alone', run: go.photo }
        : {
            label: 'Lay the telescope’s picture over it',
            explain: 'The Event Horizon Telescope’s, as seen from Earth',
            run: go.photo,
          },
      {
        label: 'See it as from Earth',
        explain: 'Close, along the line of sight',
        run: go.fromEarth,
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
