import { Vector3 } from 'three';
import { HORIZON } from '../../astro/expansion';
import { limb, type Projection } from '../../globe/galaxyProjection';

const origin = new Vector3();
type Pen = CanvasRenderingContext2D;

/** The sphere of the horizon, `edge` pixels out, `named` where there is room for its name. */
function horizon(ctx: Pen, view: Projection, edge: number, side: number, named: boolean): void {
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, edge);
  glow.addColorStop(0, '#142c4555');
  glow.addColorStop(0.86, '#19365344');
  glow.addColorStop(1, '#397a9355');
  ctx.fillStyle = glow;
  ctx.strokeStyle = '#7dd6e1cc';
  ctx.beginPath();
  ctx.arc(0, 0, edge, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (!named) return;
  ctx.fillStyle = '#adedf2';
  // Earlier on the clock it is the horizon of someone here then, far inside the oldest light's
  // sphere, whose light is only reaching us now (#1986).
  const then = view.horizonMly < HORIZON * 999;
  const words = then ? 'Horizon then, from here' : 'Observable horizon';
  ctx.fillText(view.width < 370 ? 'Horizon' : words, 0, side * (edge - 19));
}

/** Distance guides in present-day comoving coordinates, drawn as near as space then had them
 * (#1950); the horizon as far as light had come by then. The observer is at Earth even when the
 * virtual camera has backed out beyond the horizon. Without `guides`, the horizon alone. */
export function observable(ctx: Pen, view: Projection, distance: number, guides = true): void {
  const radius = view.horizonMly;
  if (distance <= radius) return;
  const centre = view.project(origin);
  if (!centre) return;
  const { x, y, scale } = centre;
  const edge = limb(radius, distance, scale);
  const extent = Math.hypot(view.width, view.height);
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 1;
  ctx.font = '12px system-ui';
  ctx.textAlign = 'center';
  // On wider displays the time panel occupies the top left of the map.
  const side = view.width > 740 ? 1 : -1;
  // With a light followed, its story names the ring by its mark while this is too small for it.
  if (edge <= extent) horizon(ctx, view, edge, side, guides || edge > 100);
  ctx.setLineDash([3, 5]);
  ctx.strokeStyle = '#83b7db55';
  ctx.fillStyle = '#adcadf';
  // Drawn closer, the young universe has no true distances to mark (#1951).
  for (const gly of !guides || view.closer > 1 ? [] : [15, 30]) {
    const r = limb(gly * 1000 * view.stretch, distance, scale);
    if (r < 70 || r > extent || edge - r < 44) continue;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillText(String(gly) + ' billion light-years', 0, side * (r + 10));
  }
  ctx.restore();
}
