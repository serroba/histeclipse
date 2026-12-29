/**
 * Each metal as one cube at true size (#2075): all the world has mined of it by a year, or made
 * for steel and aluminium, as tonnes over the metal's density. Pure: the cubes, the row they stand
 * in, and what is said of them; `cubeScene.ts` draws them.
 */

import { METAL_NAMES, METALS, type MetalId } from '../../../../data/metals';
import type { CurveRow } from '../../curveList';
import { LOOKS, materialOf, type Minerals } from '../model';

/**
 * Tonnes a cubic metre of each metal, solid: NIST's table of the elements (`nistDensities`).
 * Steel is taken as iron, which is nearly all of it.
 */
export const DENSITIES: Readonly<Record<MetalId, number>> = {
  steel: 7.874,
  aluminium: 2.699,
  copper: 8.96,
  nickel: 8.902,
  cobalt: 8.9,
  silver: 10.5,
  gold: 19.32,
};

/** The years a cube's growth is marked at, like a tree's rings. */
const RING_YEARS = [1950, 1975, 2000] as const;

/** Tonnes of a metal from its record's first year to the end of `year`. */
function tonnesBy(minerals: Minerals, id: MetalId, year: number): number {
  const { from, tonnes } = materialOf(minerals, id);
  return tonnes
    .slice(0, Math.max(0, year - from + 1))
    .reduce<number>((sum, each) => sum + (each ?? 0), 0);
}

/** Metres along a side of the cube of all of a metal by a year; 0 before its record. */
export function edgeBy(minerals: Minerals, id: MetalId, year: number): number {
  return Math.cbrt(tonnesBy(minerals, id, year) / DENSITIES[id]);
}

/** A cube's place in the row, which stays as the years go by. */
export interface Plot {
  readonly id: MetalId;
  /** Metres along a side when the record ends. */
  readonly full: number;
  /** Where its left side stands along the row, metres. */
  readonly x: number;
  /** Metres along a side by each of the years marked on it. */
  readonly rings: readonly { readonly year: number; readonly edge: number }[];
}

/** Room left of each cube, as a share of its side. */
const GAP = 0.62;

/** The cubes in a row, the smallest first, each with the room it will need. */
export function rowOf(minerals: Minerals): readonly Plot[] {
  const sized = METALS.map((id) => ({ id, full: edgeBy(minerals, id, minerals.last) }));
  sized.sort((a, b) => a.full - b.full);
  let end = 0;
  return sized.map(({ id, full }) => {
    const x = end + full * GAP;
    end = x + full;
    const rings = RING_YEARS.map((year) => ({ year, edge: edgeBy(minerals, id, year) }));
    return { id, full, x, rings: rings.filter(({ edge }) => edge > 0) };
  });
}

/** Metres as a reader would say them: to the metre under 100, then to the ten. */
export function metresWords(metres: number): string {
  const said = metres < 100 ? Math.round(metres) : Math.round(metres / 10) * 10;
  return `${said.toLocaleString('en')} m`;
}

/** What a cube holds by a year: "all mined 1900–1975". */
const heldWords = (minerals: Minerals, id: MetalId, year: number): string =>
  `all ${LOOKS[id].how} ${String(materialOf(minerals, id).from)}–${String(Math.min(year, minerals.last))}`;

/** A cube's name and size, over it: the picked one also says what it holds. */
export function cubeWords(minerals: Minerals, id: MetalId, year: number, picked: boolean): string {
  const edge = edgeBy(minerals, id, year);
  const name = METAL_NAMES[id];
  if (edge === 0)
    return picked ? `${name}: the record starts in ${String(materialOf(minerals, id).from)}` : '';
  const size = `${name}: ${metresWords(edge)} a side`;
  return picked ? `${size}\n${heldWords(minerals, id, year)}` : size;
}

/** The list's rows among the cubes: each cube's side in the year, a dash before its record. */
export function cubeRows(minerals: Minerals, year: number): readonly CurveRow<MetalId>[] {
  return METALS.map((id) => {
    const edge = edgeBy(minerals, id, year);
    return { id, name: METAL_NAMES[id], value: edge === 0 ? '–' : metresWords(edge) };
  });
}

/** Under the list: what the sizes are, and that the place is made up. */
export function cubeNote(minerals: Minerals, year: number): string {
  const held = String(Math.min(year, minerals.last));
  return `One side of each cube by ${held}: all of the metal since its record starts, as one solid block. The plain is made up.`;
}

/** On the layer's chip: the cubes stand nowhere on Earth. */
export const MADE_UP = {
  short: 'cubes on a made-up plain',
  full: 'Each cube is all of one metal the world has mined or made by the year shown, as one solid block at true size. The plain they stand on is not a real place.',
} as const;

/** The cubes in words, for a reader who cannot see them. */
export function cubesSaid(minerals: Minerals, id: MetalId, year: number): string {
  const held = Math.min(year, minerals.last);
  const known = rowOf(minerals).filter((plot) => edgeBy(minerals, plot.id, held) > 0);
  const sizes = known.map((plot) => {
    const metres = metresWords(edgeBy(minerals, plot.id, held));
    return `${METAL_NAMES[plot.id].toLowerCase()} ${metres}`;
  });
  const picked = cubeWords(minerals, id, held, true).replaceAll('\n', ', ');
  if (known.length === 0) return `In ${String(held)} no cube stands yet. ${picked}.`;
  return `By ${String(held)}, as one solid cube at true size: ${picked}. One side of every cube: ${sizes.join(', ')}. The plain they stand on is not a real place.`;
}
