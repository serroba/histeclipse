import { comovingDistance } from '../../astro/expansion';
import { equatorial, type Projection } from '../../globe/galaxyProjection';
import type { Galaxy, Survey } from '../../data/survey';

export type Tile = Survey['tiles'][number];
interface Point {
  x: number;
  y: number;
}
type Pen = CanvasRenderingContext2D;

export function nearest(points: (Point | null)[], x: number, y: number, tolerance: number): number {
  let best = -1;
  let limit = tolerance * tolerance;
  for (const [i, p] of points.entries()) {
    if (!p) continue;
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < limit) {
      limit = d;
      best = i;
    }
  }
  return best;
}

function mark(ctx: Pen, point: Point) {
  const { x, y } = point;
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#061225';
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.fillRect(x - 1.8, y - 1.8, 3.6, 3.6);
}

function locate([, ra, dec, z]: Galaxy) {
  return {
    position: equatorial(ra, dec, 1000 * comovingDistance(z)),
    colour: z < 0.2 ? '#76e3dfff' : z < 0.3 ? '#a8c3ffdb' : '#ffca85ce',
  };
}

/** The visible batch alone, in the globe's reference frame. Region selection is a filter.
 * Cache the cosmology lookup and spherical conversion across frames and changes of selection. */
export function plot(
  pick: (index: number) => void,
  invalidate: () => void,
): {
  show(rows: Galaxy[], index: number): void;
  draw: (ctx: Pen, projection: Projection, markTarget?: boolean) => void;
  hit: (x: number, y: number) => boolean;
} {
  let targets: ReturnType<typeof locate>[] = [];
  let first: Galaxy | undefined;
  let selected = -1;
  let points: (Point | null)[] = [];
  return {
    show(rows: Galaxy[], index: number) {
      if (rows[0] !== first || rows.length !== targets.length) {
        first = rows[0];
        targets = rows.map(locate);
      }
      selected = index;
      invalidate();
    },
    draw(ctx: Pen, projection: Projection, markTarget = true) {
      const size = projection.width < 480 ? 1.45 : 2;
      points = targets.map(({ position, colour }) => {
        const p = projection.project(position);
        if (!p || p.x < 0 || p.x > projection.width || p.y < 0 || p.y > projection.height)
          return null;
        // At horizon scale, a whole survey region spans only a few pixels.
        const side = Math.min(size, Math.max(0.5, 60 * p.scale));
        ctx.fillStyle = colour;
        ctx.fillRect(p.x - side / 2, p.y - side / 2, side, side);
        return p;
      });
      const point = points[selected];
      if (point && markTarget) mark(ctx, point);
    },
    hit(x: number, y: number) {
      const index = nearest(points, x, y, 12);
      if (index < 0) return false;
      pick(index);
      return true;
    },
  };
}
