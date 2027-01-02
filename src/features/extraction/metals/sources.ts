/**
 * Where a metal's halo and lights come from (#2075), as it is told: what its tonnes are tonnes of, what
 * the record leaves out, whose the lights are, and links to each source.
 */

import { METAL_NAMES, type MetalId } from '../../../data/metals';
import type { MetalLights } from '../../../state/slices/extraction';
import type { MarkerCardContent } from '../../../ui/markerCard';
import { element } from '../../../ui/dom';
import { links } from '../sourcesCard';
import { DENSITIES } from './cubes/cubeModel';
import { BUS_LENGTH, PERSON_HEIGHT, TOWER_HEIGHT } from './cubes/sizes';
import { LOOKS, materialOf, type Minerals, type MineralsByCountry } from './model';

/** A line of the card: what it is about, and what is so. */
type Fact = readonly [string, string];

/** What a reader could take a metal's tonnes for, and what they are. */
const COUNTS: Readonly<Record<MetalId, string>> = {
  steel:
    'All the steel the world makes in a year, from iron ore and from scrap melted down again, so the same iron can count more than once. It is not metal mined.',
  aluminium:
    'New aluminium, smelted from ore. Aluminium melted down and used again is not in it. The lights are where it is smelted, which is often far from where the ore is mined.',
  copper:
    'The copper in the ore mined, not the weight of the ore or of the rock moved to reach it.',
  nickel:
    'The nickel in the ore mined, not the weight of the ore or of the rock moved to reach it.',
  cobalt: 'The cobalt in the ore mined, most of it dug along with copper or nickel.',
  silver:
    'The silver in the ore mined, not the weight of the ore or of the rock moved to reach it.',
  gold: 'The gold in the ore mined, not the weight of the ore or of the rock moved to reach it.',
};

/** Great mines a reader will miss among the names, and why. */
const NOT_NAMED: Partial<Record<MetalId, string>> = {
  copper:
    ' They are not the world’s largest: Escondida and Grasberg report their copper and not their ore, and Chuquicamata is not in the list.',
};

/** What the white points are, for a metal some mines report. */
function minesWords(id: MetalId): string {
  const { dug } = LOOKS[id];
  if (dug === null) return 'None: no mine in the list reports cobalt.';
  const what =
    id === 'steel'
      ? 'Iron mines'
      : id === 'aluminium'
        ? 'Mines that dig aluminium’s ore'
        : `${METAL_NAMES[id]} mines`;
  return `${what} that report what they dig, from the first year each does, 2000 at the earliest. Many mines report nothing, so an empty place is not a place without mines. The eight that reported the most ore in any one year are named, where there is room.${NOT_NAMED[id] ?? ''} What counts as ore differs: a few report several times what their mill took in, which may include other rock.`;
}

/** How a cube's size is worked out, and the things beside it. */
function cubeFacts(id: MetalId, from: number): readonly Fact[] {
  const name = METAL_NAMES[id];
  const density = `${String(DENSITIES[id])} tonnes a cubic metre`;
  return [
    [
      'The cube',
      `Every year’s tonnes since ${String(from)}, added up and divided by ${
        id === 'steel'
          ? `iron’s density, ${density}, as steel is nearly all iron`
          : `the density of solid ${name.toLowerCase()}, ${density}`
      }. The metal alone: the rock moved to get it is not in it, and much of the metal is still in use.`,
    ],
    [
      'Beside it',
      `The Eiffel Tower, ${String(TOWER_HEIGHT)} m, by the large cubes. By the small ones, a bus ${String(BUS_LENGTH)} m long and people ${String(PERSON_HEIGHT)} m tall, sizes we chose. The plain is made up.`,
    ],
  ];
}

const LAND_SOURCES = [
  'xu2026MinedLand',
  'xu2026MinedLandPaper',
  'tangWerner2023',
  'maus2022Polygons',
] as const;

/** Where the lights come from while they show the land mines took (#2078), and their limits. */
const LAND: readonly Fact[] = [
  [
    'The lights',
    'Land cleared for mines of every kind, coal’s among them: the outlines do not say what each mine digs. Each light is a patch of ground about 25 km across, as wide as the cube root of the land cleared in it since 1985. Worked out by Xu and colleagues from satellite maps of what covers the ground.',
  ],
  [
    'Close up',
    'The outlines of the 2,610 mines of 5 km² or more, which hold 68% of the land, as they were by about 2020. We left out bends of less than 60 m and holes under 5 hectares. Each is filled the more of its land had been cleared by the year shown, green where half or more of that was seen green again, and blue where most has no known year. The year is of the whole mine: the outline does not grow.',
  ],
  [
    'Their dates',
    'In steps of five years, as the year is only known roughly: right to within five years for 67% of the places the authors checked. Over half of the mines’ land was never seen to change. It was mined before 1985, or was bare already, as in Chile’s desert, and shows only from 2022: a patch is blue where most of its land is like that.',
  ],
  [
    'What they leave out',
    'Land cleared, grown over and cleared again counts each time. Small mines, and those deep underground, can be missing.',
  ],
  [
    'Green again',
    'A patch or a mine is green once the land seen to turn back to plants or crops is half or more of what was cleared there: 29,300 km² in the world by 2022. It says what covers the ground, planted or grown by itself, not that the place is as it was, and some of it was cleared again since. It is much less sure than the clearing: for China, another set of maps found a quarter as much land green again, 791 km² and not 3,059, from 2001 to 2022.',
  ],
  [
    'Sharing them',
    'Our file of this land is under CC BY-SA 4.0, as part of the outlines are: use it with credit, and share what you make from it under the same terms.',
  ],
];

/** Whose the lights are while they show the countries, and when. */
const countriesFacts = (before: number, last: number): readonly Fact[] => [
  [
    'The lights',
    `The countries the US Geological Survey names, in ${String(before)} and ${String(last)}. In any other year they stay as they were in the nearer of the two, dimmer.`,
  ],
];

export function metalSources(
  id: MetalId,
  minerals: Minerals,
  byCountry: MineralsByCountry | null,
  side: MetalLights,
): MarkerCardContent {
  const { from, note, estimated } = materialOf(minerals, id);
  const [before, last] = byCountry?.years ?? [minerals.last - 1, minerals.last];
  const early = estimated.includes(minerals.last)
    ? `${String(minerals.last)} is an early estimate.`
    : '';
  return {
    title: `${METAL_NAMES[id]}: sources`,
    guide: [element('p', {}, COUNTS[id])],
    facts: [
      [
        'The halo',
        [`The world’s, from ${String(from)} to ${String(minerals.last)}.`, note ?? '', early]
          .filter(Boolean)
          .join(' '),
      ],
      ...(side === 'land' ? LAND : countriesFacts(before, last)),
      ['The white points', minesWords(id)],
      ...cubeFacts(id, from),
      [
        'The land',
        'Mines of every kind covered 101,583 km² in 2019: pits, waste, dams and plants, traced on satellite images.',
      ],
    ],
    links: links([
      ...minerals.sources,
      'naturalEarth',
      ...(LOOKS[id].dug === null ? [] : ['jasansky2023']),
      'maus2022',
      ...(side === 'land' ? LAND_SOURCES : []),
      'nistDensities',
      'eiffelTower',
    ]),
  };
}
