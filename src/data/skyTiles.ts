/**
 * Galaxies in evenly thinned levels of sky tiles: DESI DR1's clustering targets (#1936), from the
 * universe provider's release 1.3.0, and the 6dF Galaxy Survey's southern sky (#1937), from 1.5.0,
 * each a tile set of its own in the same levels and encoding. A set's index may name the earlier
 * release that holds its tile files, which it pins by SHA-256.
 *
 * In DESI's set: Level 0 holds 1/256 of every tracer, each finer level the next share
 * down to all of them, picked by a fixed hash of the TARGETID: the same fraction of DESI wherever
 * the camera looks. Level L is cut into an octree of depth L over right ascension, sin(dec) and
 * ln(z), so a view fetches finer tiles only where it is close.
 *
 * A tile is little-endian unsigned 16-bit triples (RA, sin Dec, ln z), grouped by tracer.
 */

import * as v from 'valibot';
import { comovingDistance } from '../astro/expansion';
import type { Fetch } from '../util/fetchJson';
import { openUniverse } from './scientificSources';

export const LEVELS = 5;
export const KINDS = ['BGS_BRIGHT', 'LRG', 'ELG_LOPnotqso', 'QSO'] as const;

/** A survey's tiles: their folder and index names, populations and source. */
export interface TileSet {
  /** The index is `<id>-<level>.json`, the tiles `<id>/<level>/<cell>.bin`. */
  readonly id: 'tiles' | 'south';
  readonly kinds: readonly string[];
  readonly source: string;
  /** The first of its kinds among the points' colours. */
  readonly firstKind: number;
}
export const DESI: TileSet = { id: 'tiles', kinds: KINDS, source: 'desiDR1', firstKind: 0 };
export const SOUTH: TileSet = {
  id: 'south',
  kinds: ['6dFGS'],
  source: 'sixdfgsDR3',
  firstKind: KINDS.length,
};
const DIVISORS = [256, 64, 16, 4, 1] as const;
const STEPS = 65535;
const Z_MIN = 0.01;
const Z_MAX = 3.5;

const count = v.pipe(v.number(), v.integer(), v.minValue(0));
const cellNumber = v.pipe(v.number(), v.integer(), v.minValue(0));
const digest = v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/));

/** A tile: its cell, a count for each of the set's kinds, and its SHA-256. */
export type Chunk = readonly [number, ...(number | string)[]];

function chunkOf(set: TileSet) {
  return v.pipe(
    v.strictTuple([cellNumber, ...set.kinds.map(() => count), digest]),
    v.transform((tuple): Chunk => tuple),
  );
}

function index(level: number, set: TileSet) {
  return v.pipe(
    v.strictObject({
      schemaVersion: v.literal(1),
      sources: v.strictTuple([v.literal(set.source)]),
      level: v.literal(level),
      divisor: v.literal(DIVISORS[level] ?? 0),
      kinds: v.strictTuple(set.kinds.map((kind) => v.literal(kind))),
      // The client decodes with its own constants: any other encoding is refused.
      encoding: v.strictObject({
        ra: v.strictTuple([v.literal(0), v.literal(360)]),
        sinDec: v.strictTuple([v.literal(-1), v.literal(1)]),
        lnZ: v.pipe(
          v.strictTuple([v.number(), v.number()]),
          v.check(
            ([low, high]) =>
              Math.abs(low - Math.log(Z_MIN)) < 1e-12 && Math.abs(high - Math.log(Z_MAX)) < 1e-12,
          ),
        ),
      }),
      totals: v.strictTuple(set.kinds.map(() => count)),
      chunks: v.pipe(v.array(chunkOf(set)), v.maxLength(8 ** level)),
      /** The earlier release whose files these are, if not this one's. */
      release: v.optional(v.pipe(v.string(), v.regex(/^\d{1,3}\.\d{1,3}\.\d{1,3}$/))),
    }),
    v.check(({ chunks }) =>
      chunks.every(
        ([cell], i) => cell < 8 ** level && (i === 0 || cell > (chunks[i - 1]?.[0] ?? 0)),
      ),
    ),
  );
}

export interface TileIndex {
  readonly level: number;
  readonly kinds: readonly string[];
  readonly totals: readonly number[];
  readonly chunks: readonly Chunk[];
  readonly release?: string | undefined;
}

/** A tile's count for each kind of its set. */
export function chunkCounts(chunk: Chunk, set: TileSet = DESI): number[] {
  return chunk.slice(1, 1 + set.kinds.length).map(Number);
}

function chunkDigest(chunk: Chunk): string {
  return String(chunk[chunk.length - 1]);
}

export function loadTileIndex(
  fetchJson: Fetch,
  level: number,
  set: TileSet = DESI,
): Promise<TileIndex> {
  return openUniverse(fetchJson).then((read) =>
    read(set.id + '-' + String(level), index(level, set)),
  );
}

/** Points of one tile: positions in millions of light-years from Earth, each one's distance and
 * its tracer (an index into KINDS). */
export interface TileCloud {
  readonly positions: Float32Array;
  readonly distances: Float32Array;
  readonly kinds: Uint8Array;
}

let lookup: { distance: Float32Array; sinDec: Float32Array; cosDec: Float32Array } | undefined;
/** Each quantised redshift's comoving distance, and each declination step's sine and cosine. */
function tables() {
  if (lookup) return lookup;
  const distance = new Float32Array(STEPS + 1);
  const sinDec = new Float32Array(STEPS + 1);
  const cosDec = new Float32Array(STEPS + 1);
  const low = Math.log(Z_MIN);
  const span = Math.log(Z_MAX) - low;
  for (let q = 0; q <= STEPS; q++) {
    distance[q] = 1000 * comovingDistance(Math.exp(low + (span * q) / STEPS));
    const s = (2 * q) / STEPS - 1;
    sinDec[q] = s;
    cosDec[q] = Math.sqrt(Math.max(0, 1 - s * s));
  }
  return (lookup = { distance, sinDec, cosDec });
}

/** Decode a tile's bytes, laid out as the index's counts say. Equatorial axes as `equatorial`. */
export function decodeTile(bytes: Uint8Array, chunk: Chunk, set: TileSet = DESI): TileCloud {
  const counts = chunkCounts(chunk, set);
  const total = counts.reduce((sum, n) => sum + n, 0);
  if (bytes.byteLength !== 6 * total) throw new RangeError('Tile size does not match its index');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const { distance, sinDec, cosDec } = tables();
  const positions = new Float32Array(3 * total);
  const distances = new Float32Array(total);
  const kinds = new Uint8Array(total);
  let point = 0;
  counts.forEach((n, kind) => {
    kinds.fill(set.firstKind + kind, point, point + n);
    for (let end = point + n; point < end; point++) {
      const ra = (view.getUint16(6 * point, true) / STEPS) * 2 * Math.PI;
      const dec = view.getUint16(6 * point + 2, true);
      const d = distance[view.getUint16(6 * point + 4, true)] ?? 0;
      const r = d * (cosDec[dec] ?? 0);
      positions[3 * point] = r * Math.cos(ra);
      positions[3 * point + 1] = r * Math.sin(ra);
      positions[3 * point + 2] = d * (sinDec[dec] ?? 0);
      distances[point] = d;
    }
  });
  return { positions, distances, kinds };
}

/** A tile's points, from the release `home` that holds its file if not the pinned one. */
export async function loadTile(
  fetchJson: Fetch,
  level: number,
  entry: Chunk,
  set: TileSet = DESI,
  home?: string,
): Promise<TileCloud> {
  const length = 6 * chunkCounts(entry, set).reduce((s, n) => s + n, 0);
  const read = await openUniverse(fetchJson);
  const path = set.id + '/' + String(level) + '/' + String(entry[0]) + '.bin';
  const bytes = await read.bytes(path, chunkDigest(entry), length, home);
  return decodeTile(bytes, entry, set);
}

/** The box of a cell at `level` in (RA, sin Dec, ln z), each from 0 to 1. */
export function cellBox(level: number, cell: number): [number, number, number, number] {
  const side = 2 ** level;
  const a = Math.floor(cell / (side * side));
  const b = Math.floor(cell / side) % side;
  const c = cell % side;
  return [a / side, b / side, c / side, 1 / side];
}

/** Where a point of the unit (RA, sin Dec, ln z) box is, in Mly, and its distance from Earth. */
export function boxPoint(u: number, w: number, x: number): { x: number; y: number; z: number } {
  const ra = u * 2 * Math.PI;
  const s = 2 * w - 1;
  const c = Math.sqrt(Math.max(0, 1 - s * s));
  const low = Math.log(Z_MIN);
  const d = 1000 * comovingDistance(Math.exp(low + (Math.log(Z_MAX) - low) * x));
  return { x: d * c * Math.cos(ra), y: d * c * Math.sin(ra), z: d * s };
}
