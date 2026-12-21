/**
 * Which DESI sky tiles to hold on the GPU as the camera moves (#1936). Level 0, 1 in 256 of every
 * target, is always there once the view reaches DESI's nearest galaxies. A finer level's tiles are
 * wanted where their cell is in view and spans at least a quarter of the screen. A level is
 * fetched whole or not at all, after the coarser one has arrived and only if all its wanted tiles
 * fit the device's point budget: a budget running out halfway through a level would leave some
 * regions denser than others. A tile fades in when it arrives and out when no longer wanted,
 * so detail grows and recedes rather than pops, and a region once visited does not stay denser
 * than the rest. When a wanted tile does not fit the budget, tiles no longer wanted are freed,
 * least recently wanted first.
 */

import { Vector3 } from 'three';
import {
  boxPoint,
  cellBox,
  chunkCounts,
  DESI,
  LEVELS,
  loadTile,
  loadTileIndex,
  type Chunk,
  type TileIndex,
  type TileSet,
} from '../../data/skyTiles';
import type { Projection } from '../../globe/galaxyProjection';
import type { Fetch } from '../../util/fetchJson';
import type { GalaxyPoints } from './galaxyPoints';

/** The nearest DESI galaxy is at z = 0.01, about 140 Mly: below half that, nothing shows. */
export const TILES_FROM_MLY = 70;
const FADE_MS = 500;
const IN_FLIGHT = 12;
/** A finer tile is wanted once its cell's radius on screen reaches this share of the screen. */
const REFINE = 0.25;

/** Points the device holds at most: phones and small windows less. */
export function pointBudget(width: number): number {
  return width < 740 ? 300_000 : 1_200_000;
}

interface Tile {
  readonly key: string;
  readonly level: number;
  readonly chunk: Chunk;
  /** The release that holds its file, if not the pinned one. */
  readonly home: string | undefined;
  readonly points: number;
  readonly centre: Vector3;
  readonly radius: number;
  state: 'idle' | 'loading' | 'ready' | 'failed';
  /** The first frame that could draw it, once it is ready; -1 until then. */
  readyAt: number;
  wantedAt: number;
}

/** A ready tile's opacity at frame time `now`: fading in from arrival, out once unwanted. */
function fade(tile: Tile | undefined, now: number): number {
  if (tile?.state !== 'ready') return 0;
  if (tile.readyAt < 0) tile.readyAt = now;
  const coming = (now - tile.readyAt) / FADE_MS;
  const going = tile.level === 0 ? 1 : 1 - (now - tile.wantedAt) / FADE_MS;
  return Math.max(0, Math.min(1, coming, going));
}

/** The sphere round a cell: from 27 points of its box, enough for cells this smooth. */
export function bounds(level: number, cell: number): { centre: Vector3; radius: number } {
  const [u, w, x, side] = cellBox(level, cell);
  const corners: Vector3[] = [];
  for (const a of [0, 0.5, 1])
    for (const b of [0, 0.5, 1])
      for (const c of [0, 0.5, 1]) {
        const p = boxPoint(u + a * side, w + b * side, x + c * side);
        corners.push(new Vector3(p.x, p.y, p.z));
      }
  const low = corners[0]?.clone() ?? new Vector3();
  const high = low.clone();
  for (const p of corners) {
    low.min(p);
    high.max(p);
  }
  const centre = low.add(high).multiplyScalar(0.5);
  return { centre, radius: Math.max(...corners.map((p) => p.distanceTo(centre))) };
}

/** How big a tile's cell looks, in pixels of radius: 0 when out of view, Infinity around the eye. */
export function onScreen(view: Projection, centre: Vector3, radius: number): number {
  const away = view.eye.distanceTo(centre);
  if (away <= radius) return Infinity;
  const p = view.project(centre);
  if (!p) return 0;
  // `scale` is in today's units: a cell, like space, was smaller by the stretch.
  const r = radius * p.scale * view.stretch;
  const inside = p.x > -r && p.x < view.width + r && p.y > -r && p.y < view.height + r;
  return inside ? r : 0;
}

export interface TileField {
  /** Chooses and fetches tiles for this view; true while a tile is still fading in. */
  update(view: Projection, rangeMly: number, now: number, overviewOnly?: boolean): boolean;
  /** A tile's opacity now, 0 to 1. */
  opacity(key: string, now: number): number;
  /** Level 0's count for each of the set's kinds, once its index is read. */
  readonly totals: readonly number[] | undefined;
  /** Whether level 0 failed to load, to offer a retry. */
  readonly failed: boolean;
  retry(): void;
  dispose(): void;
}

function newTile(set: TileSet, level: number, chunk: Chunk, home: string | undefined): Tile {
  const cell = chunk[0];
  const { centre, radius } = bounds(level, cell);
  return {
    // DESI's keys are bare, as before the second set; another set's start with its id.
    key: (set === DESI ? '' : set.id + '/') + String(level) + '/' + String(cell),
    level,
    chunk,
    home,
    points: chunkCounts(chunk, set).reduce((s, c) => s + c, 0),
    centre,
    radius,
    state: 'idle',
    readyAt: -1,
    wantedAt: -Infinity,
  };
}

/** The tiles this view wants, coarsest and biggest first, marked as wanted at `now`. */
function choose(
  tiles: Iterable<Tile>,
  view: Projection,
  rangeMly: number,
  now: number,
  levels: number,
): Tile[] {
  const wanted: { tile: Tile; size: number }[] = [];
  for (const tile of tiles) {
    if (tile.level >= levels) continue;
    // Points beyond twice the range are not drawn: neither is a cell wholly beyond it.
    if (tile.centre.length() - tile.radius > 2 * rangeMly) continue;
    const size = tile.level === 0 ? Infinity : onScreen(view, tile.centre, tile.radius);
    if (size < REFINE * Math.max(view.width, view.height)) continue;
    tile.wantedAt = now;
    wanted.push({ tile, size });
  }
  wanted.sort((a, b) => a.tile.level - b.tile.level || b.size - a.size);
  return wanted.map(({ tile }) => tile);
}

/** Whether a ready tile is still fading in, or out after it stopped being wanted. */
function fading(tile: Tile, now: number): boolean {
  if (tile.state !== 'ready') return false;
  fade(tile, now);
  const leaving = tile.level > 0 && tile.wantedAt < now && now - tile.wantedAt < FADE_MS;
  return now - tile.readyAt < FADE_MS || leaving;
}

/** Each level's index, read once on demand; its tiles join `tiles` as it arrives. */
function indexReader(
  fetchJson: Fetch,
  set: TileSet,
  tiles: Map<string, Tile>,
  invalidate: () => void,
  disposed: () => boolean,
) {
  const states: (Promise<void> | 'ready' | 'failed' | undefined)[] = [];
  let totals: number[] | undefined;
  return {
    read(level: number) {
      if (states[level] !== undefined) return;
      states[level] = loadTileIndex(fetchJson, level, set).then(
        (index: TileIndex) => {
          if (disposed()) return;
          for (const chunk of index.chunks) {
            const tile = newTile(set, level, chunk, index.release);
            tiles.set(tile.key, tile);
          }
          if (level === 0) totals = [...index.totals];
          states[level] = 'ready';
          invalidate();
        },
        () => {
          if (disposed()) return;
          states[level] = 'failed';
          invalidate();
        },
      );
    },
    get totals() {
      return totals;
    },
    get failed() {
      return states[0] === 'failed';
    },
    retry() {
      for (let level = 0; level < LEVELS; level++)
        if (states[level] === 'failed') states[level] = undefined;
    },
  };
}

/**
 * Frees unwanted finer tiles, least recently wanted first, until `room` more points fit the
 * budget beside those this field holds and has on their way. Only this field's own tiles count:
 * the points layer is shared, and another field's points must not starve this one.
 */
function makeRoom(
  tiles: Iterable<Tile>,
  points: GalaxyPoints,
  room: number,
  budget: number,
  now: number,
): boolean {
  const all = [...tiles];
  let held = all.reduce((sum, t) => sum + (t.state === 'ready' ? t.points : 0), 0);
  const fits = () => held + room <= budget;
  const spare = all
    .filter((t) => t.state === 'ready' && t.level > 0 && t.wantedAt < now)
    .sort((a, b) => a.wantedAt - b.wantedAt);
  for (const tile of spare) {
    if (fits()) break;
    points.drop(tile.key);
    held -= tile.points;
    tile.state = 'idle';
    tile.readyAt = -1;
  }
  return fits();
}

/** A tile set's field, holding at most `share` of the device's point budget. */
export function tileField(
  fetchJson: Fetch,
  points: GalaxyPoints,
  invalidate: () => void,
  set: TileSet = DESI,
  share = 1,
): TileField {
  const tiles = new Map<string, Tile>();
  let disposed = false;
  const indices = indexReader(fetchJson, set, tiles, invalidate, () => disposed);
  let inFlight = 0;
  let arriving = 0; // points of tiles on their way, already counted against the budget

  function settled(tile: Tile) {
    inFlight--;
    arriving -= tile.points;
    if (!disposed) invalidate();
    return !disposed;
  }
  function fetchTile(tile: Tile) {
    tile.state = 'loading';
    inFlight++;
    arriving += tile.points;
    loadTile(fetchJson, tile.level, tile.chunk, set, tile.home).then(
      (cloud) => {
        if (!settled(tile)) return;
        points.put(tile.key, cloud);
        tile.state = 'ready';
        tile.readyAt = -1;
      },
      () => {
        if (settled(tile)) tile.state = 'failed';
      },
    );
  }

  return {
    update(view, rangeMly, now, overviewOnly = false) {
      if (rangeMly < TILES_FROM_MLY) return false;
      indices.read(0);
      const budget = pointBudget(view.width) * share;
      const levels = overviewOnly ? 1 : LEVELS;
      const wanted = choose(tiles.values(), view, rangeMly, now, levels);
      for (const tile of wanted) if (tile.level + 1 < levels) indices.read(tile.level + 1);
      for (let level = 0; level < levels; level++) {
        const here = wanted.filter((tile) => tile.level === level);
        const idle = here.filter((tile) => tile.state === 'idle');
        const need = idle.reduce((sum, tile) => sum + tile.points, 0);
        if (level > 0 && !makeRoom(tiles.values(), points, arriving + need, budget, now)) break;
        for (const tile of idle) if (inFlight < IN_FLIGHT) fetchTile(tile);
        if (here.some((tile) => tile.state === 'loading' || tile.state === 'idle')) break;
      }
      // Every tile, not the first fading one only: this also starts each new tile's fade.
      return [...tiles.values()].filter((tile) => fading(tile, now)).length > 0;
    },
    opacity(key, now) {
      return fade(tiles.get(key), now);
    },
    get totals() {
      return indices.totals;
    },
    get failed() {
      const first = [...tiles.values()].find((tile) => tile.level === 0);
      return indices.failed || first?.state === 'failed';
    },
    retry() {
      indices.retry();
      for (const tile of tiles.values()) if (tile.state === 'failed') tile.state = 'idle';
    },
    dispose() {
      disposed = true;
      for (const tile of tiles.values()) if (tile.state === 'ready') points.drop(tile.key);
      tiles.clear();
    },
  };
}
