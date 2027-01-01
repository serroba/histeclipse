/**
 * What is told of each place in the Galaxy, beside the view once the camera is there
 * (`told/placeStory.ts`): the black holes stars left (`galaxyBlackHoles`), the Sun's place and
 * each spiral arm, with the views to go on to. Sagittarius A* has a way in of its own
 * (`centreStory.ts`).
 *
 * Pure: no DOM.
 */

import { SUN_RADIUS_KM } from '../../astro/stellarSize';
import { SOURCES } from '../../sources/registry';
import { ARM_PATTERN_SPEED } from '../../astro/galaxyModel';
import {
  ARMS,
  armRadius,
  galacticYearMyr,
  LY_PER_KPC,
  R0_KPC,
  SUN_SPEED_KM_S,
  Z_SUN_PC,
  type Arm,
} from '../../astro/milkyWay';
import type { MarkerCardContent, RelatedStep } from '../../ui/markerCard';
import type { BlackHole } from '../../data/blackHoles';
import { blackHoleFacts } from './blackHoleFacts';
import { moreFacts } from './blackHoleMore';
import {
  blackHoleCard,
  STELLAR_BLACK_HOLES,
  type BlackHoleGoes,
  type StellarBlackHole,
} from './galaxyBlackHoles';
import { lightYears } from './galaxyMap';

/** Where a place's steps go: each changes the view. */
export interface GalaxyGoes extends BlackHoleGoes {
  /** In to the black hole, its stars going round it; for `eht`, the Event Horizon Telescope's
   * picture laid over it. */
  readonly goInside: (centre?: 'sgra' | 'eht') => void;
  /** From behind the Sun towards the centre. */
  readonly towardsCentre: () => void;
  /** The whole Galaxy face on. */
  readonly faceOn: () => void;
  readonly winds: () => void;
  readonly exoplanets: () => void;
  /** The arm picked on the map beside the globe. */
  readonly pickArm: (id: string) => void;
}

const doi = (label: string, path: string) => ({ label, href: `https://doi.org/${path}` });

function faceOnStep(go: GalaxyGoes) {
  return {
    label: 'The Galaxy face on',
    explain: 'From above its north pole, the Sun below the centre',
    run: go.faceOn,
  };
}

/** Where else the story of Sagittarius A* leads (`centreStory.ts`). */
export function centreWays(go: GalaxyGoes): RelatedStep[] {
  return [
    faceOnStep(go),
    {
      label: 'Look towards the centre',
      explain: 'From behind the Sun, the centre 26,700 light-years beyond it',
      run: go.towardsCentre,
    },
    {
      label: 'Black hole winds',
      explain:
        'Compare the reach of winds in four other spiral galaxies with the distance from here to the Sun',
      run: go.winds,
    },
    {
      label: 'All the Milky Way’s black holes',
      explain: 'The 81 others weighed, each left by a star',
      run: go.blackHoles,
    },
  ];
}

/** The Sun's place in the Galaxy, and its way round. */
function sunCard(go: GalaxyGoes): MarkerCardContent {
  const above = Math.round((Z_SUN_PC.value / 1000) * LY_PER_KPC);
  const plusMinus = Math.round((Z_SUN_PC.sigma / 1000) * LY_PER_KPC);
  return {
    title: 'The Sun in the Milky Way',
    facts: [
      [
        'Where',
        `${lightYears(R0_KPC)} light-years from the centre, in the Local arm, between the Sagittarius–Carina and Perseus arms.`,
      ],
      [
        'Above the middle',
        `${String(above)} ± ${String(plusMinus)} light-years above the Galaxy’s midplane.`,
      ],
      [
        'Its way round',
        `At ${String(SUN_SPEED_KM_S)} km/s, once in about ${String(Math.round(galacticYearMyr()))} million years: some 20 times since it formed.`,
      ],
      ['Mass', '1 solar mass'],
      ['Diameter', (2 * SUN_RADIUS_KM).toLocaleString('en') + ' km (IAU reference value)'],
    ],
    links: [
      doi('Reid and others 2019', '10.3847/1538-4357/ab4a11'),
      { label: SOURCES.prsa2016.name, href: SOURCES.prsa2016.url },
    ],
    note: 'The stars drawn round it out to some 1,600 light-years are Hipparcos stars at their measured distances; beyond, the Galaxy is a model of where its stars are, not the stars themselves.',
    related: [
      {
        label: 'Back to the Solar System',
        explain: 'The planets’ orbits out to the Kuiper belt',
        run: go.solarSystem,
      },
      {
        label: 'Zoom to nearby systems',
        explain: 'Visit other planetary systems among the Hipparcos stars.',
        run: go.exoplanets,
      },
      faceOnStep(go),
    ],
  };
}

/** Light-years from the centre an arm reaches, where the parallaxes measure it. */
function reach(arm: Arm): [string, string] {
  const [inner, outer] = arm.beta.map((beta) => armRadius(arm, beta)).sort((a, b) => a - b) as [
    number,
    number,
  ];
  return [lightYears(inner), lightYears(outer)];
}

/** One of the spiral arms: where it runs, how it is traced and how it turns. */
function armCard(arm: Arm, go: GalaxyGoes): MarkerCardContent {
  const [inner, outer] = reach(arm);
  const turn = Math.round((2 * Math.PI) / (ARM_PATTERN_SPEED * 1.0227e-3));
  return {
    title: arm.name,
    facts: [
      [
        'Where',
        inner === outer
          ? `Some ${inner} light-years from the centre, where it is measured.`
          : `From ${inner} to ${outer} light-years from the centre, where it is measured.`,
      ],
      [
        'How it is traced',
        'By the parallaxes of masers, radio beacons in the gas round massive young stars, measured by radio telescopes linked across continents.',
      ],
      ...(arm.tangency === undefined
        ? []
        : [
            [
              'Seen edge on',
              `From the Sun, at Galactic longitude ${arm.tangency.toFixed(1)}°, where the gas seen in radio holds the fit.`,
            ] as const,
          ]),
      [
        'How it turns',
        `The arms turn together, as a pattern, once in about ${String(turn)} million years; stars go through them, crowding where an arm is.`,
      ],
    ],
    links: [
      doi('Reid and others 2019', '10.3847/1538-4357/ab4a11'),
      doi('Dias and others 2019', '10.1093/mnras/stz1196'),
    ],
    related: [
      {
        label: 'Show it on the map',
        explain: 'Picked on the Galaxy beside the globe',
        run: () => {
          go.pickArm(arm.id);
        },
      },
      faceOnStep(go),
    ],
  };
}

/** One of the file's, as a card is made from it. */
function fromFile(key: string, holes: readonly BlackHole[]) {
  const found = holes.find((each) => each.key === key);
  if (found === undefined) return undefined;
  const { facts, links, note = '' } = blackHoleFacts(found);
  return { key, name: found.name, facts, links, note };
}

/** One with a card of its own, with what the file adds to it once it is here. */
function withFile(hole: StellarBlackHole, holes: readonly BlackHole[]) {
  const found = holes.find((each) => each.key === hole.key);
  if (found === undefined) return hole;
  const has = new Set(hole.links.map(({ href }) => href.toLowerCase()));
  const more = blackHoleFacts(found).links.filter(({ href }) => !has.has(href.toLowerCase()));
  return {
    ...hole,
    facts: [...hole.facts, ...moreFacts(found)],
    links: [...hole.links, ...more],
  };
}

/** What is told of a Galaxy name's place, by its key; nothing for a key it does not know. */
export function galaxyCard(
  key: string,
  go: GalaxyGoes,
  holes: readonly BlackHole[] = [],
): MarkerCardContent | null {
  if (key === 'flare')
    return {
      title: 'SGR 1806−20',
      facts: [
        ['What', 'A magnetar, a neutron star with an intense magnetic field.'],
        [
          'Where',
          'Near the Galactic centre, about 28,400 light-years from the Solar System. The distance is uncertain by thousands of light-years.',
        ],
        [
          'The flare',
          'On 27 December 2004 the flash reached Earth’s upper atmosphere. INTEGRAL detected an echo from the Moon 2.8 seconds later.',
        ],
      ],
      note: 'The star and its field are greatly enlarged. Drag to orbit the star. Play the flare to follow the wave out to the Solar System.',
      links: [SOURCES.mcgillMagnetars, SOURCES.bibby2008, SOURCES.mereghetti2005].map(
        ({ name, url }) => ({ label: name, href: url }),
      ),
    };
  if (key === 'sun') return sunCard(go);
  const own = STELLAR_BLACK_HOLES.find((each) => each.key === key);
  const hole = own === undefined ? fromFile(key, holes) : withFile(own, holes);
  if (hole !== undefined) return blackHoleCard(hole, go);
  const arm = ARMS.find((each) => each.id === key);
  return arm === undefined ? null : armCard(arm, go);
}
