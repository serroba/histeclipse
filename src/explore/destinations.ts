/**
 * Destinations (#726): named views worth arriving at, found by topic rather than by span
 * (docs/navigation.md). Each is data: its view is a link's query, opened like a search anchor's
 * (`anchorQuery`): where it looks, when, and what is open replace the reader's; their display
 * settings stay; its layers are added to theirs. Nothing here loads a dataset: a destination's
 * layers load their own data once the view turns them on.
 */

import { FLARE_DESTINATION } from './flareDestination';
import type { Topic } from './topics';
import type { Body } from '../state/viewState';
import { PRESENT_YEAR } from '../time/present';
import { anchorQuery } from '../text/anchors';
import { frameWindow, type TimeFrame } from './frame';
import type { Anchor } from '../text/passages';

const MILKY_WAY_VIEW =
  'cam=27.1300,122.8700,360000000000000.00&t=2026-06-01T12:00Z&layers=milkyWay';
export const WIND_VIEW = `${MILKY_WAY_VIEW}&outflow=padma`;

/** Above the Galaxy's plane, 2,500 light-years from the selected black hole. */
export const BLACK_HOLE_CAMERA = 'cam=27.1300,-167.1400,3708000000000';

export type { Topic };

export interface Destination {
  /** Stable: links carry it as `explore=<id>`. */
  readonly id: string;
  readonly label: string;
  readonly topics: readonly Topic[];
  /** One or two sentences: what the view shows. */
  readonly description: string;
  /** Questions the view answers, as a visitor might ask them. */
  readonly questions: readonly string[];
  /** Other names or phrases a visitor might use to look for this view. */
  readonly searchTerms?: readonly string[];
  /** The body the view is of. */
  readonly body: Body;
  /** The view it opens: a link's query, as a search anchor's `view`. */
  readonly view: string;
  /** The time worth seeing it over (#729); its view's moment lies inside. */
  readonly frame: TimeFrame;
}

/** The site's own subject first (#949). */
const ECLIPSE_OF_THALES: Destination = {
  id: 'eclipse-of-thales',
  label: 'The eclipse of Thales',
  topics: ['space', 'people'],
  description:
    'The total eclipse of 28 May 585 BCE, said to have stopped a battle between the Lydians and the Medes: the Moon’s shadow crossing the world, and the Sun nearly covered as seen from Anatolia.',
  questions: [
    'Could an eclipse stop a battle?',
    'What did an ancient eclipse look like?',
    'Where could it be seen?',
  ],
  body: 'earth',
  frame: { kind: 'years', from: -584, to: -584 },
  view: 'cam=46.0000,-5.0000,3.40&t=-0584-05-28T16:01Z&cal=julian&loc=39.0000,35.0000&layers=eclipses&sel=solar:-0584-05-28',
};

export const TYRANNOSAURUS: Destination = {
  id: 'tyrannosaurus',
  label: 'From T. rex to the impact',
  topics: ['life', 'earth'],
  description:
    'Lift Tyrannosaurus from a fossil site to see its family. Explore the climate, then follow the asteroid impact at Chicxulub.',
  questions: ['Why did the non-avian dinosaurs disappear?'],
  searchTerms: [
    'dinosaurs',
    'Tyrannosaurus rex',
    'trex',
    'dinosaur extinction',
    'why did dinosaurs die out',
  ],
  body: 'earth',
  frame: { kind: 'ma', from: 72, to: 66 },
  view: 'ma=70&scale=all&layers=fossils&cam=53.0000,-77.8000,3.00&finds=dinosaurs:38613',
};

export const CHICXULUB: Destination = {
  id: 'chicxulub',
  label: 'The Chicxulub impact',
  topics: ['earth', 'life'],
  description:
    'Travel to the impact site 66 million years ago. Play the impact and its aftermath, then inspect the evidence for the extinction.',
  questions: ['What happened when the asteroid hit Earth?'],
  searchTerms: ['dinosaur extinction', 'asteroid impact', 'K-Pg', 'Chicxulub crater'],
  body: 'earth',
  frame: { kind: 'ma', from: 67, to: 65 },
  view: 'ma=66&scale=all&layers=extinctions&cam=25.3560,-71.0100,3.20',
};

export const DINOSAUR_MAP: Destination = {
  id: 'age-of-dinosaurs',
  label: 'The age of dinosaurs',
  topics: ['life'],
  description:
    'Explore Earth 68 million years ago. The map groups fossils of dinosaurs and their neighbours from the interval between 70 and 65 million years ago.',
  questions: ['Where have the last dinosaurs been found?'],
  body: 'earth',
  frame: { kind: 'ma', from: 80, to: 66 },
  // The map bins by younger boundary. Exactly 70 Ma selects the empty 75–70 Ma bin.
  view: 'ma=68&scale=all&layers=fossils&cam=40.0000,-100.0000,3.00',
};

export const DESTINATIONS: readonly Destination[] = [
  ECLIPSE_OF_THALES,
  {
    id: 'gravitational-waves',
    label: 'A gravitational wave',
    topics: ['space'],
    description:
      'GW150914, the first gravitational wave heard, 14 September 2015: a ring of free masses and the space about it stretched and squeezed as it passes.',
    questions: ['What does a gravitational wave do to space?', 'What did LIGO detect?'],
    body: 'earth',
    frame: { kind: 'years', from: 2015, to: 2016 },
    view: 'cam=30.5630,-90.7740,3.00&t=2015-09-14T09:50Z&wave=gw150914',
  },
  {
    id: 'neutron-star-merger',
    label: 'Two neutron stars merge',
    topics: ['space'],
    description:
      'GW170817, 17 August 2017: two neutron stars spiral together and merge 130 million light-years away, heard by LIGO and Virgo and then seen in light.',
    questions: [
      'What happens when two neutron stars collide?',
      'What was GW170817?',
      'What did LIGO hear in 2017?',
    ],
    body: 'earth',
    frame: { kind: 'years', from: 2017, to: 2018 },
    view: 'cam=30.5630,-90.7740,3.00&t=2017-08-17T12:41Z&wave=gw170817',
  },
  {
    id: 'great-telescopes',
    label: 'Great telescopes',
    topics: ['space'],
    description:
      'The most significant telescopes, on Earth from Herschel’s 40-foot of 1789 to the ELT being built, and in space from Hubble to Webb: a list to find each and go to it.',
    questions: [
      'What are the largest telescopes?',
      'Which telescopes are in space?',
      'Where are the great observatories?',
    ],
    body: 'earth',
    frame: { kind: 'years', from: 1789, to: PRESENT_YEAR },
    view: 'layers=telescopes&list=telescopes&t=2026-01-01T12:00Z&cam=20.0000,-60.0000,3.40',
  },
  {
    id: 'milky-way',
    label: 'The Sun in the Milky Way',
    topics: ['space'],
    description:
      'Out of our Galaxy, 240,000 light-years from Earth, looking down on it from its north pole: its discs, bulge and bar, the young stars along its arms, and the Sun some 26,600 light-years from the centre, going round once in about 200 million years. Turn it round, zoom back in to Earth, or go back in deep time and watch it turn.',
    questions: [
      'Where is the Sun in the Milky Way?',
      'How far are we from the Galaxy’s centre?',
      'What does the Milky Way look like from outside?',
    ],
    body: 'earth',
    frame: { kind: 'years', from: 2026, to: 2026 },
    // From the north Galactic pole (RA 192.86°, Dec 27.13°): at this moment, above longitude
    // 122.87°E, Greenwich sidereal time being 4.67 h.
    view: MILKY_WAY_VIEW,
  },
  {
    id: 'feeding-black-hole',
    label: 'Watch a black hole feed on a star',
    topics: ['space'],
    description:
      'Follow gas from the star in V616 Monocerotis (A0620−00) to the hot spot where it strikes the disc. Zoom in towards the black hole as the clock slows.',
    questions: ['How does a black hole feed on its companion?', 'Where does the gas go?'],
    searchTerms: [
      'V616 Monocerotis',
      'A0620-00',
      'how does a black hole eat a star',
      'black hole feeding on a star',
      'black hole gradually eating its orbiting star',
      'star being eaten by a black hole',
      'black hole swallowing a star',
      'black hole stealing gas from a star',
      'follow the gas stream',
      'hot spot',
      'donor star',
      'accretion disc',
      'accretion disk',
      'Roche lobe overflow',
      'mass transfer',
      'X-ray binary',
    ],
    body: 'earth',
    frame: { kind: 'years', from: 2026, to: 2026 },
    view: `${BLACK_HOLE_CAMERA}&t=2026-06-01T12:00Z&galactic=v616-mon&hole=v616-mon`,
  },
  FLARE_DESTINATION,
  {
    id: 'black-hole-winds',
    label: 'Black hole winds',
    topics: ['space'],
    description:
      'See how far winds from four active galactic centres would reach across the Milky Way, then visit each host galaxy in 3D.',
    questions: [
      'How far can a black hole wind reach?',
      'How fast can gas flow out of a galaxy’s centre?',
    ],
    body: 'earth',
    frame: { kind: 'years', from: 2026, to: 2026 },
    view: WIND_VIEW,
  },
  {
    id: 'moon-landings',
    label: 'Moon landings',
    topics: ['space'],
    description:
      'Apollo 11 coming down in the Sea of Tranquillity, 20 July 1969; search finds every other mission and landing.',
    questions: ['Where did people first walk on the Moon?'],
    body: 'moon',
    frame: { kind: 'years', from: 1969, to: 1972 },
    view: 'focus=moon&cam=0.6875,23.4333,1.80&layers=spacecraft&mission=d00273&t=1969-07-20T20:17Z',
  },
  {
    id: 'space-age',
    label: 'The space age',
    topics: ['space'],
    description:
      'Every craft sent beyond Earth orbit, from Luna 1 in January 1959, flying among the planets as time plays.',
    questions: ['What was the first craft to leave Earth?'],
    body: 'sun',
    frame: { kind: 'years', from: 1959, to: PRESENT_YEAR },
    view: 'focus=sun&cam=66.5607,-90.0000,301.05&layers=spacecraft,orbits&t=1959-01-02T16:41Z',
  },
  {
    id: 'ozone-hole',
    label: 'The ozone hole',
    topics: ['climate'],
    description:
      'The ozone layer as a surface round the Earth, the hole an opening over Antarctica on its widest day in 2006; its own bar plays the years it has data for, 1970 to 2025.',
    questions: ['What does the ozone hole look like?', 'Is the ozone hole closing?'],
    body: 'earth',
    frame: { kind: 'years', from: 1970, to: 2025 },
    view: 'cam=-60.0000,40.0000,3.40&layers=ozone&t=2006-09-22T12:00Z',
  },
  TYRANNOSAURUS,
  CHICXULUB,
  {
    id: 'human-origins',
    label: 'Human origins',
    topics: ['people', 'life'],
    description:
      'Dated finds of our species and its relatives, from Jebel Irhoud about 315,000 years ago, with competing dates side by side.',
    questions: ['Where were the first Homo sapiens?', 'When did people leave Africa?'],
    body: 'earth',
    frame: { kind: 'ma', from: 0.32, to: 0.04 },
    view: 'ma=0.315&scale=ice&layers=humans&cam=10.0000,5.0000,3.00',
  },
  {
    id: 'human-story',
    label: 'The human story',
    topics: ['people', 'life'],
    description:
      'Our species from its earliest finds, 315,000 years ago, to the end of the ice age, played in half a minute: finds appear as they are dated, and routes as they are argued for, each with the studies for and against it.',
    questions: ['How did people spread across the world?', 'Which way did people leave Africa?'],
    body: 'earth',
    frame: { kind: 'ma', from: 0.315, to: 0 },
    view: 'ma=0.315&scale=ice&layers=humans&dispersal=a&story=humans&cam=12.0000,40.0000,3.40',
  },
  {
    id: 'ancient-dna',
    label: 'Ancient DNA',
    topics: ['people'],
    description:
      'Dated ancient genomes counted by region around the year shown, here 3000 BCE, as herders spread across the steppe.',
    questions: ['Where has ancient DNA been read from people of 5,000 years ago?'],
    body: 'earth',
    frame: { kind: 'years', from: -4999, to: -999 },
    view: 't=-2999-06-01T12:00Z&layers=genomes&cam=50.0000,40.0000,3.00',
  },
  {
    id: 'states-and-empires',
    label: 'States and empires',
    topics: ['people'],
    description:
      'Borders of states through history; here the Roman Empire at its largest, in 117 CE, and its neighbours.',
    questions: ['How far did the Roman Empire reach?'],
    body: 'earth',
    frame: { kind: 'years', from: -3399, to: PRESENT_YEAR },
    view: 't=0117-08-01T12:00Z&layers=empires&cam=40.0000,20.0000,3.00',
  },
  {
    id: 'ancient-australia',
    label: 'Ancient Australia',
    topics: ['earth', 'life'],
    description:
      'Australia 100 million years ago, still joined to Antarctica far to the south, with the fossils found from that time.',
    questions: ['Where was Australia when dinosaurs lived?'],
    body: 'earth',
    // Where the plates had central Australia (Gosses Bluff) 100 million years ago (PALEOMAP).
    frame: { kind: 'ma', from: 120, to: 80 },
    view: 'ma=100&scale=all&layers=plates,fossils&cam=-46.3300,122.8100,3.00',
  },
  {
    id: 'moving-continents',
    label: 'Moving continents',
    topics: ['earth'],
    description:
      'Pangaea 250 million years ago, the continents in one, and the plates that carried them apart.',
    questions: ['What did Earth look like when the continents were one?'],
    searchTerms: ['continental drift', 'Pangaea', 'How do the continents move?'],
    body: 'earth',
    frame: { kind: 'ma', from: 300, to: 180 },
    view: 'ma=250&scale=all&layers=plates&cam=0.0000,20.0000,3.00',
  },
  DINOSAUR_MAP,
  {
    id: 'last-ice-age',
    label: 'The last ice age',
    topics: ['climate', 'earth'],
    description:
      'The Last Glacial Maximum, 21,000 years ago: ice sheets over North America and Europe, and the sea about 120 m lower.',
    questions: ['How far did the ice reach 21,000 years ago?'],
    body: 'earth',
    frame: { kind: 'ma', from: 0.03, to: 0.015 },
    view: 'ma=0.021&scale=ice&layers=sealevel&cam=55.0000,-40.0000,3.00',
  },
  {
    id: 'holocene-corridor',
    label: 'The Holocene corridor',
    topics: ['climate', 'earth'],
    description:
      'Temperature over 800,000 years over the time bar, the globe coloured as it was: the ice ages’ swings, then 10,000 years kept within about a degree, the stable band in which farming and cities arose and the planetary boundaries are set to keep us. Opens at the last ice age’s depth; drag along the chart, or play on towards today.',
    questions: [
      'Why are the planetary boundaries set where they are?',
      'How stable was the climate before industry?',
    ],
    body: 'earth',
    frame: { kind: 'ma', from: 0.8, to: 0 },
    view: 'ma=0.021&scale=ice&layers=temperature,sealevel&temp=krapp&tshow=change&cam=40.0000,-35.0000,4.00',
  },
  {
    id: 'planetary-boundaries',
    label: 'Planetary boundaries',
    topics: ['climate'],
    description:
      'The nine Earth-system processes that keep the planet in a Holocene-like state, as a wheel beside the globe: seven of nine crossed in the Planetary Health Check 2026, six in [Richardson et al. (2023)](richardson2023). Pick one to see its values and the layers that draw it.',
    questions: ['How many planetary boundaries have we crossed?', 'Is the ozone layer recovering?'],
    body: 'earth',
    frame: { kind: 'years', from: 2023, to: 2026 },
    view: 'layers=boundaries&t=2026-06-01T12:00Z',
  },
  {
    id: 'hothouse-earth',
    label: 'A hothouse Earth',
    topics: ['climate'],
    description:
      'The Paleocene–Eocene Thermal Maximum, 56 million years ago: one of the warmest times since the dinosaurs.',
    questions: ['How warm has Earth been?'],
    body: 'earth',
    frame: { kind: 'ma', from: 60, to: 50 },
    view: 'ma=56&scale=all&layers=temperature&cam=20.0000,0.0000,3.00',
  },
];

/** The destination with this id, if there is one. */
export function destinationById(id: string): Destination | undefined {
  return DESTINATIONS.find((destination) => destination.id === id);
}

/** The destinations under a topic, in the registry's order. */
export function destinationsIn(topic: Topic): Destination[] {
  return DESTINATIONS.filter((destination) => destination.topics.includes(topic));
}

/** A destination as an anchor to open: its view, saying which destination it is. */
/** A destination as an anchor: its view, the bar fitted to its time (#749), and its name. */
export function destinationAnchor(destination: Destination): Anchor {
  const view = new URLSearchParams(destination.view);
  for (const [key, value] of Object.entries(frameWindow(destination.frame, PRESENT_YEAR))) {
    view.set(key, value);
  }
  view.set('explore', destination.id);
  return {
    body: destination.body,
    label: destination.label,
    view: view.toString().replaceAll('%2C', ',').replaceAll('%3A', ':'),
  };
}

/**
 * The link to open: for a link naming a destination and no view of its own (no `t`, `ma` or
 * `cam`), the destination's view laid over it, as opening it would; any other link as it is.
 */
export function arrivalSearch(search: string): string {
  const params = new URLSearchParams(search);
  const id = params.get('explore');
  if (id === null || ['t', 'ma', 'cam'].some((key) => params.has(key))) return search;
  const destination = destinationById(id);
  if (destination === undefined) return search;
  return `?${anchorQuery(destinationAnchor(destination), params.toString())}`;
}
