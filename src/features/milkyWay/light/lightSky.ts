/**
 * A ray of light on its way to us, drawn in space among the galaxies: its path, where it has got to,
 * where the oldest light left, and a grid that stretches with space. The horizon is the far view's
 * own (`observable.ts`).
 */

import type { Vector3 } from 'three';
import { limb, type Projection } from '../../../globe/galaxyProjection';
import { OLDEST_LIGHT, type LightMoment, type LightSource } from './lightAt';
import { pathPlane } from './lightCamera';

type Pen = CanvasRenderingContext2D;
type Point = NonNullable<ReturnType<Projection['project']>>;

/** The sides of the grid's squares today, in billions of light-years. */
export const SQUARE_GLY = 10;
const LIGHT = '#ffcf73';
const SOURCE = '#ffe4af';
const OLDEST = '#dc9dfb';

const at = (way: Vector3, gly: number): Vector3 => way.clone().multiplyScalar(gly * 1000);

function line(ctx: Pen, from: Point, to: Point): void {
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
}

/** Squares on the plane the path lies in, out to where the oldest light left. Gone before they are
 * too small to tell apart. */
function grid(ctx: Pen, view: Projection, way: Vector3, home: Point): void {
  const side = home.scale * SQUARE_GLY * 1000 * view.stretch;
  const shown = Math.min(1, Math.max(0, (side - 5) / 14));
  if (shown === 0) return;
  const { along, across } = pathPlane(way);
  const edge = OLDEST_LIGHT.comovingGly;
  ctx.strokeStyle = '#8fc4ea';
  ctx.globalAlpha = 0.24 * shown;
  const count = Math.floor(edge / SQUARE_GLY);
  for (let i = -count; i <= count; i++) {
    const off = i * SQUARE_GLY;
    const half = Math.sqrt(edge ** 2 - off ** 2);
    for (const [one, other] of [
      [along, across],
      [across, along],
    ] as const) {
      const ends = [-half, half].map((end) => view.project(at(one, off).add(at(other, end))));
      if (ends[0] && ends[1]) line(ctx, ends[0], ends[1]);
    }
  }
  ctx.globalAlpha = 1;
}

function words(ctx: Pen, text: string, x: number, y: number, colour: string): void {
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#060d1bd9';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

/** Where the oldest light we see left: a sphere about us, by its limb. */
function oldest(ctx: Pen, view: Projection, rangeMly: number, home: Point): void {
  const radius = limb(OLDEST_LIGHT.comovingGly * 1000 * view.stretch, rangeMly, home.scale);
  if (radius < 4 || radius > view.width + view.height) return;
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = OLDEST;
  ctx.beginPath();
  ctx.arc(home.x, home.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (radius < 60) return;
  const text = 'Where the oldest light left';
  if (view.width < 740) {
    ctx.textAlign = 'center';
    words(ctx, text, home.x, home.y - radius - 14, OLDEST);
  } else {
    ctx.textAlign = 'left';
    words(ctx, text, home.x + 0.72 * radius + 10, home.y + 0.72 * radius, OLDEST);
  }
}

/** The light: a glow, and its bright middle. */
function glow(ctx: Pen, { x, y }: Point): void {
  const shine = ctx.createRadialGradient(x, y, 0, x, y, 18);
  shine.addColorStop(0, '#fff2ad');
  shine.addColorStop(0.3, '#ffb441a8');
  shine.addColorStop(1, '#ff8d3100');
  ctx.fillStyle = shine;
  ctx.beginPath();
  ctx.arc(x, y, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(x, y, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

/** The place the light leaves, and its name where there is room beside home. The oldest light's is
 * named by its ring. */
function leaves(ctx: Pen, place: Point, home: Point, name: string): void {
  const { x, y } = place;
  ctx.beginPath();
  ctx.moveTo(x, y - 7);
  ctx.lineTo(x + 7, y);
  ctx.lineTo(x, y + 7);
  ctx.lineTo(x - 7, y);
  ctx.closePath();
  ctx.lineWidth = 2;
  ctx.fillStyle = '#705028';
  ctx.strokeStyle = SOURCE;
  ctx.fill();
  ctx.stroke();
  if (name === OLDEST_LIGHT.name || Math.hypot(x - home.x, y - home.y) < 46) return;
  ctx.textAlign = 'center';
  words(ctx, name, x, y + (y < home.y ? -16 : 18), SOURCE);
}

function path(
  ctx: Pen,
  view: Projection,
  way: Vector3,
  home: Point,
  source: LightSource,
  { among }: LightMoment,
): void {
  const place = view.project(at(way, source.comovingGly));
  const light = among === null ? null : view.project(at(way, among));
  if (!place) return;
  ctx.strokeStyle = LIGHT;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 6]);
  line(ctx, light ?? place, home);
  ctx.setLineDash([]);
  if (light) {
    ctx.lineWidth = 2.5;
    line(ctx, place, light);
  }
  leaves(ctx, place, home, source.name);
  if (light) glow(ctx, light);
}

/** Draws it all over the galaxies, for a camera `rangeMly` from home. `source` is null until it is
 * known: what is ours to see stands without it. */
export function paintLight(
  ctx: Pen,
  view: Projection,
  rangeMly: number,
  way: Vector3,
  source: LightSource | null,
  moment: LightMoment,
): void {
  const home = view.project(at(way, 0));
  if (!home) return;
  ctx.save();
  ctx.font = '12px system-ui';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 1;
  grid(ctx, view, way, home);
  oldest(ctx, view, rangeMly, home);
  if (source) path(ctx, view, way, home, source, moment);
  ctx.restore();
}
