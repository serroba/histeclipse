/**
 * The heliosphere's edges as drawn and told (#1329): what the layer is given at a moment, and
 * what is told of each crossing.
 */

import {
  edgeAu,
  upwindDirection,
  type Boundary,
  type Crossing,
  type Heliosphere,
} from '../../astro/heliosphere';
import { SOURCES } from '../../sources/registry';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { SceneEdges } from './edgesLayer';

const KM_PER_AU = 149_597_870.7;

/** Each edge's name and colour as drawn: the shock amber, the heliopause violet. */
const EDGES: Readonly<Record<Boundary, { readonly name: string; readonly colour: number }>> = {
  'termination-shock': { name: 'termination shock', colour: 0xf2b36b },
  heliopause: { name: 'heliopause', colour: 0xb79cf0 },
};

/** What each edge is. */
const WHAT: Readonly<Record<Boundary, string>> = {
  'termination-shock':
    'Where the Sun’s wind, blowing out at some 400 km/s, is slowed below the speed of sound by the gas between the stars',
  heliopause: 'Where the Sun’s wind ends and the gas between the stars begins',
};

/** What each crossing showed, as its paper reported it. */
const SEEN: Readonly<Record<string, string>> = {
  'Voyager 1 termination-shock':
    'The first crossing of the termination shock, reported from its particle instruments.',
  'Voyager 2 termination-shock':
    'It met the shock some 10 AU nearer the Sun than Voyager 1 had: the shock is not round, but pushed in on the south.',
  'Voyager 1 heliopause':
    'The Sun’s particles about it fell away and cosmic rays from the galaxy rose: it had left the Sun’s wind, the first craft in interstellar space.',
  'Voyager 2 heliopause':
    'Cosmic rays from the galaxy rose and the Sun’s particles fell away, as at Voyager 1’s crossing six years before, but nearer the Sun and on the other side.',
};

/** An ISO day in words: "25 August 2012". */
function longDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return `${String(day)} ${MONTHS[(month ?? 1) - 1] ?? ''} ${String(year)}`;
}

/** A crossing as a label names it: "Voyager 1 · heliopause, 2012". */
export function crossingName(crossing: Crossing): string {
  return `${crossing.craft} · ${EDGES[crossing.boundary].name}, ${crossing.date.slice(0, 4)}`;
}

/** What the layer is given at a moment: the Sun from Earth (km), the shells, the crossings, and
 * which of these is told of, by its place in the list. */
export function sceneEdges(
  heliosphere: Heliosphere,
  sunKm: readonly [number, number, number],
  told: string | null = null,
): SceneEdges {
  return {
    sunKm,
    upwind: upwindDirection(heliosphere),
    shells: (['termination-shock', 'heliopause'] as const).map((boundary) => ({
      km: edgeAu(heliosphere, boundary) * KM_PER_AU,
      colour: EDGES[boundary].colour,
    })),
    crossings: heliosphere.crossings.map((crossing, k) => ({
      // Told of beside the view, its craft says which it is, in little room.
      name: String(k) === told ? crossing.craft : crossingName(crossing),
      km: [sunKm[0] + crossing.km[0], sunKm[1] + crossing.km[1], sunKm[2] + crossing.km[2]],
    })),
    told,
  };
}

/** What is told of a crossing: what the edge is, when and how far out it was, and what was seen. */
export function crossingCard(crossing: Crossing): MarkerCardContent {
  const source =
    crossing.source in SOURCES ? SOURCES[crossing.source as keyof typeof SOURCES] : null;
  return {
    title: `${crossing.craft} crosses the ${EDGES[crossing.boundary].name}`,
    facts: [
      [
        'What',
        `${WHAT[crossing.boundary]}. ${crossing.craft} crossed it on ${longDate(crossing.date)}, ${crossing.distanceAu.toFixed(1)} times as far from the Sun as Earth is.`,
      ],
      ['What it saw', SEEN[`${crossing.craft} ${crossing.boundary}`] ?? ''],
    ],
    links: source === null ? [] : [{ label: source.name, href: source.url }],
    note: 'Where it was: JPL Horizons. Only where the two Voyagers crossed are the edges measured; elsewhere they are drawn round, at the distance the two met them, which they are not.',
  };
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
