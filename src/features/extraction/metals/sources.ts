/**
 * Where a metal's halo and lights come from (#2075), on a card: what its tonnes are tonnes of, what
 * the record leaves out, whose the lights are, and links to each source.
 */

import { METAL_NAMES, type MetalId } from '../../../data/metals';
import type { MarkerCardContent } from '../../../ui/markerCard';
import { element } from '../../../ui/dom';
import { links } from '../sourcesCard';
import { DENSITIES } from './cubes/cubeModel';
import { BUS_LENGTH, PERSON_HEIGHT, TOWER_HEIGHT } from './cubes/sizes';
import { LOOKS, materialOf, type Minerals, type MineralsByCountry } from './model';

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
  return `${what} that report what they dig, from the first year each does, 2000 at the earliest. Many mines report nothing, so an empty place is not a place without mines.`;
}

/** How a cube's size is worked out, and the things beside it. */
function cubeFacts(id: MetalId, from: number): readonly (readonly [string, string])[] {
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

export function metalSources(
  id: MetalId,
  minerals: Minerals,
  byCountry: MineralsByCountry | null,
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
      [
        'The lights',
        `The countries the US Geological Survey names, in ${String(before)} and ${String(last)}. In any other year they stay as they were in the nearer of the two, dimmer.`,
      ],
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
      'nistDensities',
      'eiffelTower',
    ]),
  };
}
