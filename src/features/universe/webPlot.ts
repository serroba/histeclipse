import type { Galaxy, Survey } from '../../data/survey';
import { element } from '../../ui/dom';

export type Tile = Survey['tiles'][number];
interface Point {
  x: number;
  y: number;
}
const radians = Math.PI / 180;

// Radius encodes the measured redshift. Declination is collapsed over a ten-degree strip.
export function projection(
  width: number,
  height: number,
  tile?: Tile,
): (ra: number, z: number) => Point {
  if (tile) {
    const left = 130 + tile.sky * 20;
    const near = (tile.depth + 1) / 10;
    return (ra, z) => ({
      x: 46 + ((width - 63) * (ra - left)) / 20,
      y: height - 31 - (height - 51) * (z - near) * 10,
    });
  }
  const radius = Math.min((width - 42) / (2 * Math.sin(50 * radians)), height - 56);
  const bottom = (height + radius) / 2;
  return (ra, z) => ({
    x: width / 2 + ((radius * z) / 0.4) * Math.sin((ra - 180) * radians),
    y: bottom - ((radius * z) / 0.4) * Math.cos((ra - 180) * radians),
  });
}

export function nearest(points: Point[], x: number, y: number, tolerance: number): number {
  let best = -1;
  let limit = tolerance * tolerance;
  for (const [i, p] of points.entries()) {
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < limit) {
      limit = d;
      best = i;
    }
  }
  return best;
}

type Pen = CanvasRenderingContext2D;
type Project = ReturnType<typeof projection>;
function grid(ctx: Pen, project: Project, tile?: Tile) {
  const left = tile ? 130 + tile.sky * 20 : 130;
  const wide = tile ? 20 : 100;
  const near = tile ? (tile.depth + 1) / 10 : 0.1;
  const deep = tile ? 0.1 : 0.3;
  ctx.font = '12px system-ui';
  ctx.strokeStyle = '#335471';
  ctx.fillStyle = '#bed0e6';
  ctx.textAlign = 'center';
  for (let i = 0; i <= 5; i++) {
    const ra = left + (wide * i) / 5;
    const a = project(ra, near);
    const b = project(ra, near + deep);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.fillText(String(ra) + '°', b.x, tile ? a.y + 21 : b.y - 11);
  }
  ctx.textAlign = 'right';
  const steps = tile ? 4 : 3;
  for (let i = 0; i <= steps; i++) {
    const z = near + (deep * i) / steps;
    ctx.beginPath();
    for (let j = 0; j <= 80; j++) {
      const p = project(left + (wide * j) / 80, z);
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    const a = project(left, z);
    ctx.fillText(z.toFixed(tile ? 3 : 1), tile ? a.x - 6 : a.x + 6, tile ? a.y + 4 : a.y + 18);
  }
  if (!tile) {
    const origin = project(180, 0);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f4dfad';
    ctx.fillText('Us', origin.x, origin.y + 7);
  }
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

function paint(ctx: Pen, rows: Galaxy[], tile: Tile | undefined, selected: number) {
  const { clientWidth: w, clientHeight: h } = ctx.canvas;
  if (w < 80 || h < 80) return [];
  const dpr = Math.min(window.devicePixelRatio, 2);
  ctx.canvas.width = Math.round(w * dpr);
  ctx.canvas.height = Math.round(h * dpr);
  ctx.scale(dpr, dpr);
  const project = projection(w, h, tile);
  grid(ctx, project, tile);
  const side = w < 480 ? 1.35 : 1.95;
  const points = rows.map(([, ra, , z]) => {
    const p = project(ra, z);
    ctx.fillStyle = z < 0.2 ? '#76e3dfff' : z < 0.3 ? '#a8c3ffdb' : '#ffca85ce';
    ctx.fillRect(p.x - side / 2, p.y - side / 2, side, side);
    return p;
  });
  const point = points[selected];
  if (point) mark(ctx, point);
  return points;
}

interface Plot {
  canvas: HTMLCanvasElement;
  show: (rows: Galaxy[], tile: Tile | undefined, selected: number) => void;
  dispose: () => void;
}

export function plot(pick: (index: number) => void): Plot {
  const canvas = element('canvas', {
    class: 'web-plot',
    tabindex: '0',
    role: 'img',
    'aria-label':
      'Measured redshift against right ascension. Pick a point or browse galaxies with the arrow keys.',
  });
  let points: Point[] = [];
  let draw: () => void = () => undefined;
  const resize = new ResizeObserver(() => {
    draw();
  });
  resize.observe(canvas);
  canvas.addEventListener('click', (event) => {
    const box = canvas.getBoundingClientRect();
    const index = nearest(points, event.clientX - box.left, event.clientY - box.top, 16);
    if (index >= 0) pick(index);
  });
  return {
    canvas,
    show(rows, tile, selected) {
      draw = () => {
        const ctx = canvas.getContext('2d');
        points = ctx ? paint(ctx, rows, tile, selected) : [];
      };
      draw();
    },
    dispose() {
      resize.disconnect();
      draw = () => undefined;
      points = [];
    },
  };
}
