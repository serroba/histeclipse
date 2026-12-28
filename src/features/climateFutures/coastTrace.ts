import type { CoastField } from './seaLevel';
import type { ElevationGrid } from '../../data/landSea';
import type { HistoryPainter } from '../../globe/layerHost';
import { valueAt } from '../../util/arrays';

/** The colour of the shore once the sea has risen: the outline's, and its key's on the bar. */
export const SHORE_COLOUR = '#58fff1';

export type Rise = number | { field: CoastField; stress: boolean };

// Offshore points are sampled only near the moving coast. The map's -3 to
// +7 m encoding bounds which terrain nodes can change sides. Missing values
// stay as gaps rather than inheriting the global median.
function seaSurface(grid: ElevationGrid, rise: Rise) {
  const cache = new Map<number, number | null>();
  function at(k: number) {
    if (typeof rise === 'number') return rise;
    const known = cache.get(k);
    if (known !== undefined) return known;
    const latitude = 90 - (180 * Math.floor(k / grid.columns)) / (grid.rows - 1);
    const longitude = (360 * (k % grid.columns)) / (grid.columns - 1) - 180;
    const { regional } = rise.field({ latitude, longitude });
    const level = regional ? regional[rise.stress ? 'high' : 'median'] : null;
    cache.set(k, level);
    return level;
  }
  function relative(k: number) {
    const z = valueAt(grid.values, k) + grid.lowest;
    return z - (at(k) ?? Number.NaN);
  }
  return {
    below: (k: number) => {
      const z = valueAt(grid.values, k) + grid.lowest;
      return z < -3 || (z < 7 && relative(k) < 0);
    },
    fraction: (a: number, b: number) => {
      const from = relative(a);
      return from / (from - relative(b));
    },
  };
}

type Segment = (x: number, y: number, endX: number, endY: number) => void;

// The shelf excludes disconnected basins. Extend its open ocean only through
// adjacent low nodes, wrapping the repeated date line. No diagonal shortcuts.
function connected(grid: ElevationGrid, below: (k: number) => boolean) {
  const { columns, rows, values, lowest } = grid;
  const width = columns - 1;
  const wet = new Uint8Array(width * rows);
  const front: number[] = [];
  function reach(i: number) {
    if (i < 0 || i >= wet.length || wet[i] === 1 || !below(i + Math.floor(i / width))) return;
    wet[i] = 1;
    front.push(i);
  }
  function grow(i: number) {
    reach(i - width);
    reach(i + width);
    reach(i % width === 0 ? i + width - 1 : i - 1);
    reach(i % width === width - 1 ? i - width + 1 : i + 1);
  }
  for (let i = 0; i < wet.length; i++) {
    const z = valueAt(values, i + Math.floor(i / width)) + lowest;
    if (z < 0 && below(i + Math.floor(i / width))) wet[i] = 1;
  }
  for (let i = 0; i < wet.length; i++) if (wet[i] === 1) grow(i);
  for (const i of front) grow(i);
  return wet;
}

// Interpolate crossings along edges of the 0.1° grid. In a saddle, keep
// diagonally opposite wet corners separate.
export function traceCoast(grid: ElevationGrid, rise: Rise, line: Segment): void {
  const { columns, rows } = grid;
  const width = columns - 1;
  const { below, fraction } = seaSurface(grid, rise);
  const wet = connected(grid, below);
  for (let y = 0; y < rows - 1; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const j = x === width - 1 ? i - x : i + 1;
      const a = wet[i],
        b = wet[j],
        c = wet[j + width],
        d = wet[i + width];
      if (a === b && a === c && a === d) continue;
      const k = y * columns + x;
      const top = a !== b ? x + fraction(k, k + 1) : null;
      const left = a !== d ? y + fraction(k, k + columns) : null;
      const bottom = d !== c ? x + fraction(k + columns, k + columns + 1) : null;
      const right = b !== c ? y + fraction(k + 1, k + columns + 1) : null;
      edges(line, x, y, [top, right, bottom, left], a === 1);
    }
  }
}

function edges(
  line: Segment,
  x: number,
  y: number,
  [top, right, bottom, left]: [number | null, number | null, number | null, number | null],
  first: boolean,
) {
  if ([top, right, bottom, left].some((v) => v !== null && !Number.isFinite(v))) return;
  const points = [];
  if (top !== null) points.push([top, y] as const);
  if (right !== null) points.push([x + 1, right] as const);
  if (bottom !== null) points.push([bottom, y + 1] as const);
  if (left !== null) points.push([x, left] as const);

  if (points.length === 4 && first) points.push(...points.splice(0, 1));
  const [a, b, c, d] = points;
  if (a && b) line(...a, ...b);
  if (c && d) line(...c, ...d);
}

// The climate paint slot replaces the base map. Keep the present shelf and
// land visible for orientation while only the projected outline moves.
const terrain = new WeakMap<ElevationGrid, HTMLCanvasElement>();
function backdrop(grid: ElevationGrid) {
  const previous = terrain.get(grid);
  if (previous) return previous;
  const canvas = document.createElement('canvas');
  canvas.width = grid.columns;
  canvas.height = grid.rows;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const image = ctx.createImageData(grid.columns, grid.rows);
  for (let i = 0; i < grid.values.length; i++) {
    const z = valueAt(grid.values, i) + grid.lowest;
    const t = z < 0 ? 1 + z / 200 : z / 55;
    image.data[4 * i] = z < 0 ? 12 + 12 * t : 207 - 74 * t;
    image.data[4 * i + 1] = z < 0 ? 43 + 52 * t : 187 - 36 * t;
    image.data[4 * i + 2] = z < 0 ? 76 + 45 * t : 130 - 10 * t;
    image.data[4 * i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  terrain.set(grid, canvas);
  return canvas;
}

export function coastPainter(grid: ElevationGrid, rise: Rise): HistoryPainter {
  const terrainMap = backdrop(grid);
  const path = new Path2D();
  traceCoast(grid, rise, (x, y, a, b) => {
    path.moveTo(x, y);
    path.lineTo(a, b);
  });
  return (canvas) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(canvas.width / (grid.columns - 1), canvas.height / (grid.rows - 1));
    if (terrainMap) ctx.drawImage(terrainMap, -0.5, -0.5);
    ctx.lineCap = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#092743';
    ctx.stroke(path);
    ctx.strokeStyle = rise === 0 ? '#e3edf7' : SHORE_COLOUR;
    ctx.lineWidth = 1.6;
    ctx.stroke(path);
    ctx.restore();
  };
}
