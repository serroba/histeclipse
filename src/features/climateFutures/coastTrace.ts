import { coastCells, type Rise } from './coastCells';
import type { ElevationGrid } from '../../data/landSea';
import type { HistoryPainter } from '../../globe/layerHost';
import { valueAt } from '../../util/arrays';

export type { Rise } from './coastCells';

/** Colours shared with the key on the bar. */
export const SHORE_COLOUR = '#58fff1';
export const REFERENCE_COLOUR = '#e3edf7';
const SUBMERGED_COLOUR = '#00b9bf';
export const EXPOSED_COLOUR = '#ffae59';

type Segment = (x: number, y: number, endX: number, endY: number) => void;
type Path = Pick<Path2D, 'moveTo' | 'lineTo'>;

interface Comparison {
  reference: Segment | undefined;
  before: Path;
  after: Path;
}

// At a tile shoreline both sides can round to 0 m even though the
// original, unrounded ocean mask separates them.
function crossing(a: number, b: number) {
  return a === b ? 0.5 : a / (a - b);
}

// The same crossings bound the coloured water and its outline. Walk the
// wet corners clockwise. At a saddle each wet corner has its own triangle.
function cell(
  x: number,
  y: number,
  mask: number,
  a: number,
  b: number,
  c: number,
  d: number,
  line?: Segment,
  water?: Path,
) {
  if (mask === 0) return;
  const nw = (mask & 1) !== 0;
  const ne = (mask & 2) !== 0;
  const se = (mask & 4) !== 0;
  const sw = (mask & 8) !== 0;
  const top = nw !== ne ? x + crossing(a, b) : null;
  const right = ne !== se ? y + crossing(b, c) : null;
  const bottom = sw !== se ? x + crossing(d, c) : null;
  const left = nw !== sw ? y + crossing(a, d) : null;
  if (top !== null && right !== null && bottom !== null && left !== null) {
    saddle(x, y, nw, top, right, bottom, left, line, water);
  } else {
    perimeter(x, y, mask, top, right, bottom, left, line, water);
  }
}

function saddle(
  x: number,
  y: number,
  nw: boolean,
  top: number,
  right: number,
  bottom: number,
  left: number,
  line?: Segment,
  water?: Path,
) {
  function triangle(cx: number, cy: number, ax: number, ay: number, bx: number, by: number) {
    line?.(ax, ay, bx, by);
    if (water) {
      water.moveTo(cx, cy);
      water.lineTo(ax, ay);
      water.lineTo(bx, by);
    }
  }
  if (nw) {
    triangle(x + 1, y + 1, x + 1, right, bottom, y + 1);
    triangle(x, y, x, left, top, y);
  } else {
    triangle(x + 1, y, top, y, x + 1, right);
    triangle(x, y + 1, bottom, y + 1, x, left);
  }
}

function perimeter(
  x: number,
  y: number,
  mask: number,
  top: number | null,
  right: number | null,
  bottom: number | null,
  left: number | null,
  line?: Segment,
  water?: Path,
) {
  let first = true;
  let startX: number | undefined;
  let startY = 0;
  function point(px: number, py: number, crossing = false) {
    if (first) water?.moveTo(px, py);
    else water?.lineTo(px, py);
    first = false;
    if (crossing) {
      if (startX === undefined) {
        startX = px;
        startY = py;
      } else line?.(startX, startY, px, py);
    }
  }
  if ((mask & 1) !== 0) point(x, y);
  if (top !== null) point(top, y, true);
  if ((mask & 2) !== 0) point(x + 1, y);
  if (right !== null) point(x + 1, right, true);
  if ((mask & 4) !== 0) point(x + 1, y + 1);
  if (bottom !== null) point(bottom, y + 1, true);
  if ((mask & 8) !== 0) point(x, y + 1);
  if (left !== null) point(x, left, true);
}

/** In gaps only the known reference line remains. Tiles supply their joined masks. */
export function traceCoast(
  grid: ElevationGrid,
  rise: Rise,
  line: Segment,
  comparison?: Comparison,
  surface = coastCells(grid, rise),
): void {
  const { columns, values, lowest } = grid;
  const { cells, level } = surface;
  for (let i = 0; i < cells.length; i += 3) {
    const k = valueAt(cells, i);
    const x = k % columns;
    const y = Math.floor(k / columns);
    const a = valueAt(values, k) + lowest;
    const b = valueAt(values, k + 1) + lowest;
    const c = valueAt(values, k + columns + 1) + lowest;
    const d = valueAt(values, k + columns) + lowest;
    const ar = a - level(k);
    const br = b - level(k + 1);
    const cr = c - level(k + columns + 1);
    const dr = d - level(k + columns);
    const covered = Number.isFinite(ar + br + cr + dr);
    if (comparison)
      cell(
        x,
        y,
        valueAt(cells, i + 1),
        a,
        b,
        c,
        d,
        comparison.reference,
        covered ? comparison.before : undefined,
      );
    if (covered) cell(x, y, valueAt(cells, i + 2), ar, br, cr, dr, line, comparison?.after);
  }
}

// The climate paint slot replaces the base map. Keep the present shelf and
// land visible for orientation while only the projected outline moves.
const terrain = new WeakMap<ElevationGrid, HTMLCanvasElement>();
function backdrop(grid: ElevationGrid, reference: Path2D) {
  const canvas = document.createElement('canvas');
  canvas.width = grid.columns;
  canvas.height = grid.rows;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  paintGround(ctx, grid, reference);
  terrain.set(grid, canvas);
  return canvas;
}

function paintGround(
  ctx: CanvasRenderingContext2D,
  grid: ElevationGrid,
  reference: Path2D,
  water?: Uint8Array,
) {
  const image = ctx.createImageData(grid.columns, grid.rows);
  for (let i = 0; i < grid.values.length; i++) {
    const z = valueAt(grid.values, i) + grid.lowest;
    const wet = water ? water[i] !== 0 : z < 0;
    const t = wet ? Math.max(0, Math.min(1, 1 + z / 200)) : Math.max(0, Math.min(1, z / 55));
    image.data[4 * i] = wet ? 12 + 12 * t : 207 - 74 * t;
    image.data[4 * i + 1] = wet ? 43 + 52 * t : 187 - 36 * t;
    image.data[4 * i + 2] = wet ? 76 + 45 * t : 130 - 10 * t;
    image.data[4 * i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  // Both nodes and cell-centred relief values sit at pixel centres.
  ctx.translate(0.5, 0.5);
  ctx.lineWidth = 2.3;
  ctx.strokeStyle = '#092743';
  ctx.stroke(reference);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = REFERENCE_COLOUR;
  ctx.stroke(reference);
}

function segment(path: Path2D): Segment {
  return (x, y, a, b) => {
    path.moveTo(x, y);
    path.lineTo(a, b);
  };
}

function drawing(
  grid: ElevationGrid,
  rise: Rise,
  cached: boolean,
  surface?: ReturnType<typeof coastCells>,
) {
  const reference = new Path2D();
  const projected = new Path2D();
  const change = new Path2D();
  const regional = typeof rise !== 'number';
  const before = regional ? new Path2D() : change;
  if (rise === 0) {
    if (!cached) traceCoast(grid, 0, segment(reference), undefined, surface);
  } else {
    traceCoast(
      grid,
      rise,
      segment(projected),
      {
        reference: cached ? undefined : segment(reference),
        before,
        after: change,
      },
      surface,
    );
    if (regional) change.addPath(before);
  }

  function overlay(ctx: CanvasRenderingContext2D, width: number) {
    // Even-odd filling removes water common to both outlines. Within the
    // reference sea, the remaining difference is newly exposed ground.
    if (rise !== 0) {
      ctx.fillStyle = SUBMERGED_COLOUR;
      ctx.fill(change, 'evenodd');
      if (regional) {
        ctx.save();
        ctx.clip(before);
        ctx.fillStyle = EXPOSED_COLOUR;
        ctx.fill(change, 'evenodd');
        ctx.restore();
      }
      // A single texture pixel keeps the reference visible when the two
      // coasts overlap and avoids expanding each short line into a polygon.
      ctx.strokeStyle = SHORE_COLOUR;
      ctx.lineWidth = width;
      ctx.stroke(projected);
    }
  }
  return { reference, overlay };
}

/** The patch canvas includes the border, one output pixel per relief sample. */
export function paintCoastTile(
  ctx: CanvasRenderingContext2D,
  grid: ElevationGrid,
  water: Uint8Array,
  rise: Rise,
  surface: ReturnType<typeof coastCells>,
): void {
  const { reference, overlay } = drawing(grid, rise, false, surface);
  ctx.save();
  paintGround(ctx, grid, reference, water);
  overlay(ctx, 1);
  ctx.restore();
}

export function coastPainter(grid: ElevationGrid, rise: Rise): HistoryPainter {
  const cached = terrain.get(grid);
  const { reference, overlay } = drawing(grid, rise, !!cached);
  const terrainMap = cached ?? backdrop(grid, reference);
  return (canvas) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(canvas.width / (grid.columns - 1), canvas.height / (grid.rows - 1));
    if (terrainMap) ctx.drawImage(terrainMap, -0.5, -0.5);
    overlay(ctx, (grid.columns - 1) / canvas.width);
    ctx.restore();
  };
}
