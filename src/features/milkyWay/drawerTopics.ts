/**
 * What the Galaxy's drawer says of each topic (#2333): its key, one sentence on what the pattern
 * in the picture means, and its list, the nearest to the Sun first. The black holes' list is its
 * own (`blackHoleList.ts`), since its file comes later.
 *
 * Pure.
 */

import { BLACK_HOLE_COUNT } from '../../astro/blackHoleNames';
import {
  ARMS,
  armRadius,
  LY_PER_KPC,
  placed,
  SUN,
  tangencyAzimuth,
  type Arm,
} from '../../astro/milkyWay';
import { valueOf, type BlackHole } from '../../data/blackHoles';
import { planetReports } from '../../data/planetReports';
import { systems } from '../../data/planetarySystems';
import type { GalaxyTopic } from '../../state/slices/galaxy';
import { nebulae } from '../nebulae';
import { BLACK_HOLE_KINDS } from './blackHoleFacts';
import { BLACK_HOLES_SAID } from './blackHoleList';
import type { GalaxyRow } from './galaxyRows';
import { GAIA_REACH, MEASURED_REACH } from './measuredPart';
import { GROUPS_SOURCES } from './starGroups';

/** With Sagittarius A*, the one no star left. */
const HOLES = BLACK_HOLE_COUNT + 1;

/** The Galaxy's nebulae: SN 1987A is in another. */
const NEBULAE = nebulae
  .filter(({ distance }) => distance < 100_000)
  .sort((a, b) => a.distance - b.distance);

const hundreds = (ly: number): string => (Math.round(ly / 100) * 100).toLocaleString('en');

/** How near an arm's middle passes the Sun, kpc, along the part the parallaxes reach. */
function nearestKpc(arm: Arm): number {
  let nearest = Infinity;
  for (let beta = arm.beta[0]; beta <= arm.beta[1]; beta += 0.25) {
    const [x, y] = placed(armRadius(arm, beta), beta);
    nearest = Math.min(nearest, Math.hypot(x - SUN[0], y - SUN[1]));
  }
  return nearest;
}

/** A star's distance from its parallax in thousandths of an arcsecond, light-years. */
const starLy = (parallax: number): number => LY_PER_KPC / parallax;

function distance(ly: number): string {
  return `${ly < 100 ? String(Number(ly.toFixed(1))) : Math.round(ly).toLocaleString('en')} light-years`;
}

const disputedReports = systems.reduce(
  (sum, system) => sum + system.planets.filter((planet) => planet.disputed).length,
  0,
);

/** Lines under a heading. */
interface RowGroup {
  readonly heading: string;
  readonly rows: readonly GalaxyRow[];
}

/** Systems with planets the reader may have heard of, by Hipparcos number, the nearest first. */
export const KNOWN_SYSTEMS = [
  { hip: 70890, name: 'Proxima Centauri' },
  { hip: 8102, name: 'Tau Ceti' },
  { hip: 113357, name: '51 Pegasi' },
  { hip: 114189, name: 'HR 8799' },
] as const;

/** The black holes the reader may have heard of: there before the file of them all is. */
export const KNOWN_HOLES: readonly GalaxyRow[] = [
  { name: 'Sagittarius A*', kind: 'giant', to: { 'data-pick': 'galaxy:centre' } },
  { name: 'Gaia BH1', kind: 'quiet', to: { 'data-pick': 'galaxy:gaia-bh1' } },
  { name: 'Cygnus X-1', kind: 'xray', to: { 'data-pick': 'galaxy:cygnus-x1' } },
];

function armRows(): RowGroup[] {
  const rows = ARMS.map((arm) => ({ arm, kpc: nearestKpc(arm) }))
    .sort((a, b) => a.kpc - b.kpc)
    .map(({ arm, kpc }) => ({
      name: arm.name,
      kind: 'arm',
      note: tangencyAzimuth(arm) === null ? 'Measured' : 'Measured, then carried on',
      first: `${hundreds(kpc * LY_PER_KPC)} light-years`,
      second: 'at its nearest',
      to: { 'data-pick': `galaxy:${arm.id}` },
    }));
  return [{ heading: 'Nearest first', rows }];
}

function nebulaRows(): RowGroup[] {
  const rows = NEBULAE.map((nebula) => ({
    name: nebula.name,
    kind: 'nebula',
    note: `Pictured by ${nebula.telescope}`,
    first: distance(nebula.distance),
    to: { 'data-nebula': nebula.id },
  }));
  return [{ heading: 'Nearest first', rows }];
}

export function systemRow(system: (typeof systems)[number], name = system.name): GalaxyRow {
  const { count, status } = planetReports(system.planets);
  return {
    name,
    kind: 'planets',
    note: count,
    ...(status ? { second: status } : {}),
    first: distance(starLy(system.parallax)),
    to: { 'data-pick': `galaxy:system-${String(system.hip)}` },
  };
}

function systemRows(nearby = false): RowGroup[] {
  const known = KNOWN_SYSTEMS.flatMap(({ hip, name }) =>
    systems.filter((each) => each.hip === hip).map((system) => systemRow(system, name)),
  );
  const all = [...systems].sort((a, b) => b.parallax - a.parallax).map((each) => systemRow(each));
  const groups: RowGroup[] = [
    { heading: 'Best known', rows: known },
    { heading: `All ${all.length.toLocaleString('en')}, nearest first`, rows: all },
  ];
  if (!nearby) groups.unshift({ heading: 'Start here', rows: [NEARBY_SYSTEMS] });
  return groups;
}

export const NEARBY_SYSTEMS: GalaxyRow = {
  name: 'Nearby systems',
  kind: 'planets',
  note: 'Go in among the Sun’s neighbours',
  to: { 'data-pick': 'galaxy:nearby' },
};

/** Where the Sun is, and the way in among its neighbours: the stars measured one by one. */
function starRows(): RowGroup[] {
  return [
    {
      heading: 'Start here',
      rows: [
        {
          name: 'The Sun',
          kind: 'sun',
          note: 'One star of the disc, in the Local arm',
          first: `${hundreds(Math.hypot(SUN[0], SUN[1]) * LY_PER_KPC)} light-years`,
          second: 'from the centre',
          to: { 'data-pick': 'galaxy:sun' },
        },
        {
          name: 'Nearby stars',
          kind: 'measured',
          note: 'Go in among the stars measured one by one',
          first: `${hundreds(MEASURED_REACH)} light-years`,
          second: 'is as far as they reach',
          to: { 'data-pick': 'galaxy:nearby' },
        },
        {
          name: 'The magnetar flare',
          kind: 'measured',
          note: 'Turn the star in 3D and follow the flash to Earth and the Moon',
          to: { 'data-pick': 'galaxy:flare' },
        },
      ],
    },
  ];
}

/** Follow gas falling in at a star, or compare winds blowing out from other galaxies. */
export const STREAM_ROW: GalaxyRow = {
  name: 'Watch a black hole feed',
  kind: 'xray',
  note: 'Follow gas from the star in V616 Monocerotis',
  to: { 'data-pick': 'galaxy:gas-stream' },
};

export const WINDS_ROW: GalaxyRow = {
  name: 'Compare black hole winds',
  kind: 'giant',
  note: 'How far four other galaxies’ winds would reach across ours',
  to: { 'data-pick': 'galaxy:winds' },
};

/** A colour of the key and what it stands for. */
interface KeyEntry {
  readonly kind: string;
  readonly text: string;
}

export interface DrawerTopic {
  readonly id: GalaxyTopic;
  readonly label: string;
  /** How many there are, where the row says it. */
  readonly count?: number;
  readonly key: readonly KeyEntry[];
  /** What the pattern means, with whom to credit where it cites (`citedText`). */
  readonly said: string;
  /** Whom to credit, at the foot of the topic (`citedText`). */
  readonly sources: string;
  /** Its list, made when it is first opened; none for the black holes, whose file comes later. */
  readonly rows: (() => RowGroup[]) | null;
}

// A black hole's mark and a star's orbit differ by shape, and so do the black holes' kinds. In the
// neighbourhood, use the same marks as the lists and say what to look for in each.
const NEARBY_KEY: DrawerTopic['key'] = [
  { kind: 'quiet', text: 'Band alone · Quiet black hole, its star at a distance' },
  { kind: 'xray', text: 'Star touching the band · Black hole feeding on its star' },
  { kind: 'lone', text: 'No band · Black hole alone in space' },
  { kind: 'sun-ring', text: 'Thin gold ring · Our Sun' },
  { kind: 'planets', text: 'Orbit with a dot · Star with reported planets' },
  { kind: 'star-dots', text: 'Star colours · Blue is hotter than orange.' },
];

export function nearbyDetails(topic: DrawerTopic): DrawerTopic {
  if (topic.id === 'black-holes') return { ...topic, label: 'Map key', key: NEARBY_KEY };
  if (topic.id !== 'planets') return topic;
  return {
    ...topic,
    label: `${systems.length.toLocaleString('en')} planetary systems`,
    key: [{ kind: 'planets', text: 'Choose a marked star or a name below.' }],
    said: `NASA flags ${String(disputedReports)} planet reports as disputed.`,
    rows: () => systemRows(true),
  };
}

const farthest = (lys: readonly number[]): string =>
  (Math.ceil(Math.max(...lys) / 100) * 100).toLocaleString('en');

export const DRAWER_TOPICS: readonly DrawerTopic[] = [
  {
    id: 'black-holes',
    label: 'Black holes',
    count: HOLES,
    key: [
      { kind: 'giant', text: 'The giant at the centre' },
      // The mark of a quiet one shows no star, though it has one: say where that is.
      { kind: 'quiet', text: 'Quiet, its star at a distance' },
      { kind: 'xray', text: 'Feeding on its star, seen in X-rays' },
      { kind: 'lone', text: BLACK_HOLE_KINDS.lone.label },
    ],
    said: BLACK_HOLES_SAID,
    sources:
      'Each black hole’s card names the papers its mass and its distance are from. Those found by Gaia: [Gaia Collaboration 2026](gaiaCollaboration2026Bh).',
    rows: null,
  },
  {
    id: 'nebulae',
    label: 'Nebulae',
    count: NEBULAE.length,
    key: [{ kind: 'nebula', text: 'A cloud of gas and dust a telescope has pictured' }],
    said: `Clouds of gas and dust to go in to, each built from a telescope’s picture. All ${String(NEBULAE.length)} are on the Sun’s side of the Galaxy, within ${farthest(NEBULAE.map((nebula) => nebula.distance))} light-years.`,
    sources: 'Each nebula credits its telescope and its picture where it is gone in to.',
    rows: nebulaRows,
  },
  {
    id: 'arms',
    label: 'Arms',
    count: ARMS.length,
    key: [{ kind: 'arm', text: 'An arm, where its young stars’ distances are measured' }],
    said: 'The arms are traced by the parallaxes of young stars ([Reid et al. 2019](reid2019)). None is mapped beyond the centre.',
    sources:
      'Arms: [Reid et al. 2019](reid2019); carried on past where they are measured, none mapped beyond the centre. Bar: [Wegg et al. 2015](wegg2015).',
    rows: armRows,
  },
  {
    id: 'planets',
    label: 'Planetary systems',
    key: [{ kind: 'planets', text: 'An orbit with a dot marks a star with reported planets.' }],
    said: `All ${systems.length.toLocaleString('en')} listed here are within ${farthest(systems.map((system) => starLy(system.parallax)))} light-years of the Sun, so in the whole Galaxy they crowd into one spot.`,
    sources:
      'Planets: [NASA Exoplanet Archive](nasaExoplanetArchive). Their stars’ distances: [Hipparcos](hipparcos).',
    rows: systemRows,
  },
  {
    id: 'stars',
    label: 'Stars',
    key: [
      { kind: 'old', text: 'Old stars of the discs' },
      { kind: 'bulge', text: 'The oldest, in the bulge and the bar' },
      { kind: 'young', text: 'Young stars along the arms' },
      { kind: 'measured', text: 'Measured star by star' },
    ],
    said: `Nearly all of this starlight is a model: points placed where the discs, the bulge, the bar and the arms are measured to be, dimmed by a model of the dust. Only near the Sun are the stars real, measured one by one: 49,454 within ${hundreds(MEASURED_REACH)} light-years, and to ${hundreds(GAIA_REACH)} a sample of the brightest. Stars like the Sun are too faint for that sample, and dust hides others.`,
    sources: `Measured stars: [Hipparcos](hipparcos), [Gaia](gaiaDr4Catalogue). ${GROUPS_SOURCES} Arms: [Reid et al. 2019](reid2019). Bar: [Wegg et al. 2015](wegg2015). Dust: [Drimmel & Spergel 2001](drimmelSpergel2001). Colours: [Flynn et al. 2006](flynn2006).`,
    rows: starRows,
  },
];

/** Half of the black holes weighed are within this of the Sun: said once their file is here. */
export function halfWithin(holes: readonly BlackHole[]): string {
  const kpc = holes.map((hole) => valueOf(hole.kpc)).sort((a, b) => a - b);
  const middle = kpc[Math.floor(kpc.length / 2)] ?? 0;
  return `Half of those a star left are within ${hundreds(middle * LY_PER_KPC)} light-years of the Sun.`;
}
