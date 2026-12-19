import { LY_PER_KPC } from '../../astro/milkyWay';
import { comovingDistance } from '../../astro/expansion';
import type { DeepContext, GalaxyContext } from '../../data/survey';
import { equatorial, type Projection } from '../../globe/galaxyProjection';

type Pen = CanvasRenderingContext2D;
type Draw = (ctx: Pen, view: Projection, rangeMly: number) => void;
type Position = ReturnType<typeof equatorial>;
interface Cell {
  x: number;
  y: number;
  count: number;
}

function redshifts(rows: GalaxyContext['rows']) {
  return rows.map(([ra, dec, z]) => {
    const distance = 1000 * comovingDistance(z);
    return { position: equatorial(ra, dec, distance), distance };
  });
}

export function fieldPlot(data: GalaxyContext): Draw {
  const galaxies = redshifts(data.rows);
  for (const [ra, dec, mpc] of data.local.rows) {
    const distance = (mpc * LY_PER_KPC) / 1000;
    galaxies.push({ position: equatorial(ra, dec, distance), distance });
  }

  return cloud(galaxies, '#87bedf');
}

export function deepPlot(data: DeepContext): Draw {
  const galaxies = cloud(redshifts(data.rows), '#e8a18d');
  const quasars = cloud(redshifts(data.quasars.rows), '#bc9af5');
  return (ctx, view, rangeMly) => {
    quasars(ctx, view, rangeMly);
    galaxies(ctx, view, rangeMly);
  };
}

/** Keep an observed position in each cell. A stronger mark means more sampled
 * objects in that patch of screen, not an estimate of physical density. */

function cloud(galaxies: ReturnType<typeof redshifts>, colour: string): Draw {
  galaxies.sort((a, b) => a.distance - b.distance);
  return (ctx, view, rangeMly) => {
    const { width, height } = view;
    const size = width < 740 ? 2 : 2.5;
    const stride = Math.ceil(width / size);
    const cells = new Map<number, Cell>();
    function add(position: Position, weight: number) {
      const p = view.project(position);
      if (!p || p.x < 0 || p.x >= width || p.y < 0 || p.y >= height) return;
      const index = Math.floor(p.x / size) + stride * Math.floor(p.y / size);
      const cell = cells.get(index);
      if (cell) cell.count += weight;
      else cells.set(index, { x: p.x, y: p.y, count: weight });
    }
    // Fade the next distances in before they would crowd the local landmarks.
    // Stop projecting beyond this band, particularly on the way back to Earth.
    for (const { position, distance } of galaxies) {
      if (distance >= 2 * rangeMly) break;
      add(position, Math.min(1, 2 * (2 - distance / rangeMly)));
    }
    ctx.save();
    ctx.fillStyle = colour;
    for (const { x, y, count } of cells.values()) {
      const strength = Math.min(1, Math.log2(1 + count) / 3);
      const width = size * (0.46 + 0.45 * strength);
      ctx.globalAlpha = Math.min(1, count) * (0.28 + 0.6 * strength);
      ctx.fillRect(x - width / 2, y - width / 2, width, width);
    }
    ctx.restore();
  };
}
