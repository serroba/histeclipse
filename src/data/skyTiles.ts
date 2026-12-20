/**
 * DESI DR1's clustering targets in evenly thinned levels of sky tiles (#1936), from the universe
 * provider's release 1.3.0. Level 0 holds 1/256 of every tracer, each finer level the next share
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
const DIVISORS = [256, 64, 16, 4, 1] as const;
const STEPS = 65535;
const Z_MIN = 0.01;
const Z_MAX = 3.5;

const count = v.pipe(v.number(), v.integer(), v.minValue(0));
const chunk = v.strictTuple([
  v.pipe(v.number(), v.integer(), v.minValue(0)),
  count,
  count,
  count,
  count,
  v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/)),
]);
function index(level: number) {
  return v.pipe(
    v.strictObject({
      schemaVersion: v.literal(1),
      sources: v.strictTuple([v.literal('desiDR1')]),
      level: v.literal(level),
      divisor: v.literal(DIVISORS[level] ?? 0),
      kinds: v.strictTuple(KINDS.map((kind) => v.literal(kind))),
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
      totals: v.strictTuple([count, count, count, count]),
      chunks: v.pipe(v.array(chunk), v.maxLength(8 ** level)),
    }),
    v.check(({ chunks }) =>
      chunks.every(
        ([cell], i) => cell < 8 ** level && (i === 0 || cell > (chunks[i - 1]?.[0] ?? 0)),
      ),
    ),
  );
}
export type TileIndex = v.InferOutput<ReturnType<typeof index>>;
export type Chunk = TileIndex['chunks'][number];

export function loadTileIndex(fetchJson: Fetch, level: number): Promise<TileIndex> {
  return openUniverse(fetchJson).then((read) => read('tiles-' + String(level), index(level)));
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
export function decodeTile(bytes: Uint8Array, [, ...rest]: Chunk): TileCloud {
  const counts = rest.slice(0, KINDS.length) as number[];
  const total = counts.reduce((sum, n) => sum + n, 0);
  if (bytes.byteLength !== 6 * total) throw new RangeError('Tile size does not match its index');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const { distance, sinDec, cosDec } = tables();
  const positions = new Float32Array(3 * total);
  const distances = new Float32Array(total);
  const kinds = new Uint8Array(total);
  let point = 0;
  counts.forEach((n, kind) => {
    kinds.fill(kind, point, point + n);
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

export async function loadTile(fetchJson: Fetch, level: number, entry: Chunk): Promise<TileCloud> {
  const [cell, ...rest] = entry;
  const length = 6 * (rest.slice(0, KINDS.length) as number[]).reduce((s, n) => s + n, 0);
  const read = await openUniverse(fetchJson);
  const bytes = await read.bytes(
    'tiles/' + String(level) + '/' + String(cell) + '.bin',
    entry[5],
    length,
  );
  return decodeTile(bytes, entry);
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
