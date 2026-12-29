/** A close-up uses ETOPO 2022 cells, including the neighbours in each tile's border. */
import type { ReliefPatch } from '../../globe/reliefPaint';
import { tileId } from '../../globe/tileGrid';
import { elementAt, valueAt } from '../../util/arrays';
import { paintCoastTile, type Rise } from './coastTrace';

interface Terrain {
  readonly columns: number;
  readonly rows: number;
  readonly lowest: 0;
  readonly values: Int16Array;
  readonly water: Uint8Array;
  readonly ocean: Uint8Array;
  /** North-west indices of cells crossed by the shore or within the range of rises and falls. */
  readonly candidates: Uint32Array;
  readonly shore: Uint32Array;
  readonly shallow: Uint32Array;
}

// Reuse decoded heights while a painted canvas holds them. An image kept
// for a later visit need not keep all its working arrays alive as well.
const decoded = new WeakMap<HTMLImageElement, WeakRef<Terrain>>();

function corners(mask: Uint8Array, k: number, n: number) {
  return (
    valueAt(mask, k) |
    (valueAt(mask, k + 1) << 1) |
    (valueAt(mask, k + n + 1) << 2) |
    (valueAt(mask, k + n) << 3)
  );
}

function touchesLand(i: number, x: number, n: number, ocean: Uint8Array) {
  return (
    (x > 0 && ocean[i - 1] === 0) ||
    (x < n - 1 && ocean[i + 1] === 0) ||
    ocean[i - n] === 0 ||
    ocean[i + n] === 0
  );
}

function coastBand(ocean: Uint8Array, values: Int16Array, n: number) {
  const candidates: number[] = [];
  const shallow: number[] = [];
  const shore: number[] = [];
  const possible = (i: number) =>
    ocean[i] === 1 ? valueAt(values, i) >= -3 : valueAt(values, i) < 7;
  for (let i = 0; i < ocean.length; i++) {
    const x = i % n;
    if (ocean[i] === 1) {
      if (valueAt(values, i) >= -3) shallow.push(i);
      if (touchesLand(i, x, n, ocean)) shore.push(i);
    }
    if (x === n - 1 || i + n >= ocean.length) continue;
    const mask = corners(ocean, i, n);
    if (
      (mask !== 0 && mask !== 15) ||
      possible(i) ||
      possible(i + 1) ||
      possible(i + n) ||
      possible(i + n + 1)
    )
      candidates.push(i);
  }
  return {
    candidates: Uint32Array.from(candidates),
    shallow: Uint32Array.from(shallow),
    shore: Uint32Array.from(shore),
  };
}

function unpack(patch: ReliefPatch, ctx: CanvasRenderingContext2D) {
  const { image, grid } = patch;
  const cached = decoded.get(image)?.deref();
  if (cached) return cached;
  const n = grid.tileSize + 2 * grid.border;
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, n, n);
  const values = new Int16Array(n * n);
  const ocean = new Uint8Array(n * n);
  const water = new Uint8Array(n * n);
  for (let i = 0; i < values.length; i++) {
    values[i] = valueAt(data, 4 * i) * 256 + valueAt(data, 4 * i + 1) - grid.offset;
    const blue = valueAt(data, 4 * i + 2);
    water[i] = blue;
    ocean[i] = blue === grid.water.ocean ? 1 : 0;
  }
  const terrain: Terrain = {
    columns: n,
    rows: n,
    lowest: 0,
    values,
    ocean,
    water,
    ...coastBand(ocean, values, n),
  };
  decoded.set(image, new WeakRef(terrain));
  return terrain;
}

// Both copies of a sample, including their padding across the date line,
// must see the same ocean estimate. North and south repeat the terminal row.
function surface({ key, grid }: ReliefPatch, rise: Rise, n: number) {
  if (typeof rise === 'number') return () => rise;
  const { tileSize, border } = grid;
  const height = 2 ** key.z * tileSize;
  const width = 2 * height;
  const levels = new Map<number, number>();
  return (k: number) => {
    const cached = levels.get(k);
    if (cached !== undefined) return cached;
    const x = (key.x * tileSize + (k % n) - border + width) % width;
    const y = Math.max(0, Math.min(height - 1, key.y * tileSize + Math.floor(k / n) - border));
    const { regional } = rise.field({
      longitude: (360 * (x + 0.5)) / width - 180,
      latitude: 90 - (180 * (y + 0.5)) / height,
    });
    const metres = regional ? regional[rise.stress ? 'high' : 'median'] : Number.NaN;
    levels.set(k, metres);
    return metres;
  };
}

function prepare(patch: ReliefPatch, rise: Rise) {
  const ctx = patch.canvas.getContext('2d');
  if (!ctx) throw new Error('Relief canvas unavailable');
  const terrain = unpack(patch, ctx);
  return { patch, terrain, ctx, level: surface(patch, rise, terrain.columns) };
}
type View = ReturnType<typeof prepare>;

function flood(view: View, rise: Rise) {
  const { terrain, level } = view;
  const { columns: n, values, ocean, shallow, shore } = terrain;
  const wet = ocean.slice();
  // Only the ocean class seeds a flood. An inland lake or depression needs
  // a path through the intervening ground, even below today's sea level.
  if (typeof rise !== 'number') {
    for (const k of shallow) if (!(valueAt(values, k) < level(k))) wet[k] = 0;
  }
  const front: number[] = [];
  function reach(k: number) {
    if (wet[k] !== 0 || valueAt(values, k) >= 7 || !(valueAt(values, k) < level(k))) return;
    wet[k] = 1;
    front.push(k);
  }
  function grow(k: number) {
    if (k % n !== 0) reach(k - 1);
    if (k % n !== n - 1) reach(k + 1);
    reach(k - n);
    reach(k + n);
  }
  function drain() {
    for (const k of front) grow(k);
    front.length = 0;
  }
  if (rise !== 0) {
    for (const k of shore) if (wet[k] === 1) grow(k);
    drain();
  }
  return { ...view, wet, reach, drain, front };
}
type Flood = ReturnType<typeof flood>;

// Adjacent tiles overlap by two borders. Exchange identical samples, never
// a diagonal step. A flood entering one edge may exit at a different edge.
function share(a: Flood, b: Flood, dx: number, dy: number) {
  const n = a.terrain.columns;
  const step = a.patch.grid.tileSize;
  const offset = (dy * n + dx) * step;
  for (let y = Math.max(0, dy * step); y < n + Math.min(0, dy * step); y++) {
    for (let x = Math.max(0, dx * step); x < n + Math.min(0, dx * step); x++) {
      const k = y * n + x;
      if (a.wet[k] === 1) b.reach(k - offset);
    }
  }
  if (!b.front.length) return false;
  b.drain();
  return true;
}

function join(tiles: Flood[]) {
  const byKey = new Map(tiles.map((tile) => [tileId(tile.patch.key), tile]));
  const pending = new Set(tiles);
  for (const tile of pending) {
    pending.delete(tile);
    const { z, x, y } = tile.patch.key;
    const columns = 2 ** (z + 1);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        if (!dx && !dy) continue;
        const neighbour = byKey.get(tileId({ z, x: (x + dx + columns) % columns, y: y + dy }));
        if (neighbour && share(tile, neighbour, dx, dy)) pending.add(neighbour);
      }
    }
  }
}

function changed({ wet, terrain }: Flood) {
  const cells: number[] = [];
  for (const k of terrain.candidates) {
    const before = corners(terrain.ocean, k, terrain.columns);
    const after = corners(wet, k, terrain.columns);
    if (before === after && (after === 0 || after === 15)) continue;
    cells.push(k, before, after);
  }
  return Uint32Array.from(cells);
}

// The footprint of visible neighbours matters when a ridge lies off tile.
// Keep just the latest band on each visible canvas, released on leaving it.
interface Band {
  readonly batch: { size: number; top: number };
  readonly terrain: Terrain;
  readonly rise: Rise;
  readonly cells: Uint32Array;
}
const bands = new WeakMap<HTMLCanvasElement, Band>();
function masks(views: View[], rise: Rise) {
  const stored = views.map((view) => bands.get(view.patch.canvas));
  const previous = stored[0]?.batch;
  if (
    previous &&
    typeof rise === 'number' &&
    previous.top === Math.ceil(rise) &&
    previous.size === views.length &&
    stored.every(
      (band, i): band is Band => band?.batch === previous && band.terrain === views[i]?.terrain,
    )
  ) {
    return stored.map((band) => band.cells);
  }
  const tiles = views.map((view) => flood(view, rise));
  if (rise !== 0) join(tiles);
  return tiles.map(changed);
}

export function paintReliefCoasts(
  tiles: readonly ReliefPatch[],
  rise: Rise,
): Set<HTMLCanvasElement> {
  const painted = new Set<HTMLCanvasElement>();
  const views = tiles.map((tile) => prepare(tile, rise));
  const masksByTile = masks(views, rise);
  const batch = {
    size: views.length,
    top: typeof rise === 'number' ? Math.ceil(rise) : Number.NaN,
  };
  views.forEach(({ ctx, patch, terrain, level }, i) => {
    const cells = elementAt(masksByTile, i);
    const last = bands.get(patch.canvas);
    // Arrival of another tile only changes this painting if it has opened
    // a path for the sea. Keep the existing pixels otherwise.
    if (
      last?.terrain !== terrain ||
      (last.rise !== rise && cells.length > 0) ||
      last.cells.length !== cells.length ||
      !cells.every((value, k) => value === last.cells[k])
    ) {
      paintCoastTile(ctx, terrain, terrain.water, rise, { cells, level });
      painted.add(patch.canvas);
    }
    bands.set(patch.canvas, { terrain, batch, rise, cells });
  });
  return painted;
}
