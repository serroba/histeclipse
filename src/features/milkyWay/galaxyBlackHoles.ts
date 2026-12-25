/**
 * The Milky Way's own black holes beside Sagittarius A* (#1938): three left by dead stars, each
 * named in the Galaxy at its measured place from the Sun, with a card of what was measured and
 * by whom, every estimate where the papers differ.
 *
 * Pure: no DOM.
 */

import { STELLAR_NAMES } from '../../astro/milkyWay';
import { J2000_TO_GALACTIC } from '../../astro/galactic';
import type { MarkerCardContent } from '../../ui/markerCard';
import { famousPicture } from './famousPictures';

type Triple = readonly [number, number, number];

/** A black hole left by a star, as its papers measure it. */
export interface StellarBlackHole {
  readonly key: string;
  readonly name: string;
  /** J2000 right ascension and declination, degrees. */
  readonly ra: number;
  readonly dec: number;
  /** Distance from the Sun the marker uses, kpc. */
  readonly kpc: number;
  readonly facts: readonly (readonly [string, string])[];
  readonly links: readonly { readonly label: string; readonly href: string }[];
  readonly note: string;
}

const doi = (label: string, path: string) => ({ label, href: `https://doi.org/${path}` });

export const STELLAR_BLACK_HOLES: readonly StellarBlackHole[] = [
  {
    key: 'gaia-bh1',
    name: STELLAR_NAMES['gaia-bh1'],
    ra: 262.17120816,
    dec: -0.58109202,
    kpc: 0.48,
    facts: [
      [
        'What',
        'The nearest black hole known: about 1,570 light-years away, in Ophiuchus. A star much like the Sun goes round it every 186 days.',
      ],
      [
        'How it was found',
        'Gaia, measuring a billion stars’ places, saw this one swing round an unseen partner. Its speeds, measured with telescopes on the ground, then weighed the partner: too heavy to be a star hidden in the light, so a black hole.',
      ],
      [
        'How heavy: estimates differ',
        '9.62 ± 0.18 Suns, from Gaia’s orbit with the star’s speeds (El-Badry and others, 2023) · 11.4, +1.5 or −1.3, from a second team’s own speeds alone, or 9.3 with both teams’ together (Chakrabarti and others, 2023)',
      ],
      [
        'How far',
        '480 parsecs from Gaia’s parallax (El-Badry and others); 468 ± 4 with Gaia’s known bias taken out (Chakrabarti and others).',
      ],
    ],
    links: [
      doi(
        'A Sun-like star orbiting a black hole: El-Badry and others (2023)',
        '10.1093/mnras/stac3140',
      ),
      doi(
        'The same black hole, a second team: Chakrabarti and others (2023)',
        '10.3847/1538-3881/accf21',
      ),
    ],
    note: 'It takes in no gas, so it gives off no X-rays: found only by the pull on its star. Placed at 480 parsecs.',
  },
  {
    key: 'gaia-bh3',
    name: STELLAR_NAMES['gaia-bh3'],
    ra: 294.8278625,
    dec: 14.9309796,
    kpc: 0.59,
    facts: [
      [
        'What',
        'The heaviest black hole known that a star left in our Galaxy: 32.70 ± 0.82 Suns, about 1,920 light-years away, in Aquila. An old giant star goes round it every 11.6 years.',
      ],
      [
        'How it was found',
        'In Gaia’s data being readied for its fourth release, from the star’s wobble, checked with Gaia’s own measures of its speed (Gaia Collaboration, Panuzzo and others, 2024).',
      ],
      [
        'Why so heavy',
        'Its star has very few elements heavier than helium, about 1/360 of the Sun’s share of iron. Stars so poor in them lose less mass to winds, so this supports the idea that such stars leave the heavy black holes that gravitational-wave detectors find (Gaia Collaboration, Panuzzo and others). The two move through the Galaxy with the ED-2 stream, what is left of a small cluster of stars that formed over 13 billion years ago (Balbinot and others, 2024).',
      ],
    ],
    links: [
      doi(
        'Discovery of a dormant 33 Sun black hole: Gaia Collaboration, Panuzzo and others (2024)',
        '10.1051/0004-6361/202449763',
      ),
      doi(
        'Part of the ED-2 star cluster: Balbinot and others (2024)',
        '10.1051/0004-6361/202450425',
      ),
    ],
    note: 'Placed at 590 parsecs, from Gaia’s parallax. Like Gaia BH1, it takes in no gas and gives off no X-rays.',
  },
  {
    key: 'cygnus-x1',
    name: STELLAR_NAMES['cygnus-x1'],
    ra: 299.59029,
    dec: 35.20158,
    kpc: 2.22,
    facts: [
      [
        'What',
        'A black hole with a massive blue star, an O star, going round it every 5.6 days: gas torn from the star glows in X-rays as it falls in. It was the first black hole shown to be one by weighing it from its star’s orbit (Gou and others, 2011).',
      ],
      [
        'How far: estimates differ',
        '1.86 kiloparsecs, about 6,100 light-years, from its radio parallax (Reid and others, 2011) · 2.22, about 7,200, measured again with the shift the star’s wind gives the radio source taken out; Gaia agrees (Miller-Jones and others, 2021)',
      ],
      [
        'How heavy: estimates differ',
        '14.8 ± 1.0 Suns, at the nearer distance (Orosz and others, 2011) · 21.2 ± 2.2, at the farther one (Miller-Jones and others, 2021): a farther star is brighter and heavier, and so must its partner be',
      ],
      [
        'How fast it spins',
        'Near the most a black hole can, from the X-ray glow of the gas close in: more than 95% of it (Gou and others, 2011), more than 99.85% (Zhao and others, 2021).',
      ],
    ],
    links: [
      doi('Its parallax: Reid and others (2011)', '10.1088/0004-637X/742/2/83'),
      doi('Its mass: Orosz and others (2011)', '10.1088/0004-637X/742/2/84'),
      doi('Its spin: Gou and others (2011)', '10.1088/0004-637X/742/2/85'),
      doi('Farther and heavier: Miller-Jones and others (2021)', '10.1126/science.abb3363'),
      doi('Its spin again: Zhao and others (2021)', '10.3847/1538-4357/abbcd6'),
    ],
    note: 'Placed at 2.22 kiloparsecs, the later distance.',
  },
];

/** Where a black hole lies in the Galaxy model, kpc, from the Sun's place `sun` in it. */
export function blackHoleAt(hole: StellarBlackHole, sun: Triple): Triple {
  const ra = (hole.ra * Math.PI) / 180;
  const dec = (hole.dec * Math.PI) / 180;
  const [x, y, z] = [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
  // Galactic axes: towards the centre (−y in the model), towards l = 90° (+x), the pole (+z).
  const [centre, turning, pole] = J2000_TO_GALACTIC.map(
    (row) => (row[0] * x + row[1] * y + row[2] * z) * hole.kpc,
  ) as [number, number, number];
  return [sun[0] + turning, sun[1] - centre, sun[2] + pole];
}

/** Steps a black hole's card offers. */
export interface BlackHoleGoes {
  readonly goInside: () => void;
  readonly solarSystem: () => void;
}

/** Its picture, if it has one: the card takes none rather than an empty one. */
function picture(key: string): Pick<MarkerCardContent, 'image'> {
  const image = famousPicture(key);
  return image ? { image } : {};
}

/** The card a stellar black hole's name opens. */
export function blackHoleCard(hole: StellarBlackHole, go: BlackHoleGoes): MarkerCardContent {
  return {
    title: hole.name,
    facts: hole.facts,
    links: hole.links,
    ...picture(hole.key),
    note: `${hole.note} Drawn as a point: a black hole of its mass is under 200 km across.`,
    related: [
      {
        label: 'Go in to Sagittarius A*',
        explain: 'The Galaxy’s own giant, 4 million Suns, its stars going round it',
        run: go.goInside,
      },
      {
        label: 'Back to the Solar System',
        explain: 'The planets’ orbits out to the Kuiper belt',
        run: go.solarSystem,
      },
    ],
  };
}
