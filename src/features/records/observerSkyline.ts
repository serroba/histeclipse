/** A surrounding, illustrative roofline. Directions stay fixed as the observer
 * turns. This scenery never enters the astronomical visibility calculations. */
import { seeded } from '../../story/seeded';
import { element } from '../../ui/dom';
import { elementAt } from '../../util/arrays';
import type { ObserverProjection } from './observerProjection';

type Point = readonly [number, number];
type Brush = CanvasRenderingContext2D;
const layers = [
  ['#383f55', '#263144', '#1b2536', '#515361'],
  ['#273249', '#1a2639', '#111c2c', '#394051'],
  ['#192339', '#121c2d', '#0b1422', '#303849'],
  ['#0f1b2a', '#0a1220', '#060d18', '#293249'],
] as const;

function scenery(city: string) {
  // Seed once per city so switching years preserves the same vantage point.
  let seed = 1;
  for (const letter of city) seed += letter.charCodeAt(0);
  const random = seeded(seed);
  return layers.map(([ridge, front, side, trim], depth) => {
    const contours = Array.from({ length: 1440 }, (_, i) => {
      const t = (i * Math.PI) / 720;
      return (
        5.5 -
        2 * depth +
        1.35 * Math.sin(t * 7 + depth * 3) +
        0.5 * Math.cos(t * 16 + depth * 4) +
        0.26 * Math.sin(t * 39 + depth) +
        0.15 * random()
      );
    });
    const houses = [];
    for (let left = 0; left < 360;) {
      const width = (1.9 + depth * 1.05) * (random() + 0.76);
      const tower = random() > 0.934;
      const roof =
        (tower ? 2.7 : 0) +
        random() * 1.8 +
        1.65 +
        Math.sin(left * 0.15 + depth * 2) * 1.15 -
        depth * 1.64;
      const tree = random() > 0.9 ? 4 + random() * 4 : 0;
      const windows = Array.from({ length: 3 }, () => random() > 0.885);
      houses.push({ left, width, roof, tower, tree, windows });
      left += width * (1 + random() * 0.18);
    }
    return { depth, ridge, front, side, trim, contours, houses };
  });
}
type Skyline = ReturnType<typeof scenery>;
type Row = Skyline[number];
type House = Row['houses'][number];

function drawing(ctx: Brush, view: ObserverProjection) {
  function poly(color: string, ...points: Point[]) {
    ctx.beginPath();
    for (const pt of points) {
      const position = view.xy(...pt);
      if (!position) return;
      ctx.lineTo(...position);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  function strip(color: string, left: number, right: number, hi: number, lo: number) {
    poly(color, [left, lo], [left, hi], [right, hi], [right, lo]);
  }
  function lamp(az: number, alt: number, radius: number) {
    const pt = view.xy(az, alt);
    if (!pt) return;
    const glow = ctx.createRadialGradient(...pt, 0, ...pt, radius);
    glow.addColorStop(0, 'rgba(255,167,76,.65)');
    glow.addColorStop(1, 'rgba(253,142,51,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(pt[0] - radius, pt[1] - radius, 2 * radius, 2 * radius);
  }
  return { poly, strip, lamp };
}
type Drawing = ReturnType<typeof drawing>;

function house({ strip, poly, lamp }: Drawing, row: Row, building: House) {
  const { front, side, trim, depth } = row;
  const { left, width, roof, tower, tree, windows } = building;
  const end = left + width,
    corner = left + width * 0.69;
  strip(front, left, corner, roof, roof - 12);
  poly(side, [corner, roof], [end, roof - 0.38], [end, roof - 11], [corner, roof - 12]);
  strip(trim, left, corner, roof + 0.09, roof - 0.07);
  if (tower) {
    for (let i = 0; i < 4; i++) {
      strip(front, left + i * width * 0.18, left + width * (0.089 + i * 0.18), roof + 0.44, roof);
    }
  } else if (tree) {
    const x = left + width * 0.92,
      top = roof + tree;
    poly(
      side,
      [x - 0.19, roof - 4],
      [x - 0.15, roof],
      [x - 0.57, roof + 1],
      [x - 0.42, top - 3],
      [x - 0.26, top - 1],
      [x, top],
      [x + 0.32, top - 1.73],
      [x + 0.51, roof + 0.72],
      [x + 0.1, roof],
      [x + 0.2, roof - 4],
    );
  } else {
    strip(front, corner - width * 0.35, corner - width * 0.11, roof + 0.58, roof);
  }
  windows.forEach((lit, index) => {
    const x = left + width * (0.12 + index * 0.187),
      y = roof - 0.52 - 0.15 * depth;
    strip(lit ? '#e2af75' : side, x, x + 0.13 + depth * 0.02, y, y - 0.26 - 0.07 * depth);
    if (lit) lamp(x, y - 0.17, 3 + depth * 1.2);
  });
}

function ridge(ctx: Brush, view: ObserverProjection, row: Row) {
  ctx.beginPath();
  const start = Math.round(view.azimuth * 4);
  for (let i = start - 470; i <= start + 470; i++) {
    const point = view.xy(i / 4, elementAt(row.contours, (i + 1440) % 1440));
    if (point) ctx.lineTo(...point);
  }
  ctx.lineTo(view.width * 3, view.height * 3);
  ctx.lineTo(-view.width * 2, view.height * 3);
  ctx.closePath();
  ctx.fillStyle = row.ridge;
  ctx.fill();
}

function rooftop({ poly, strip }: Drawing, inView: (azimuth: number) => boolean) {
  for (let i = 0; i < 40; i++) {
    const x = i * 9;
    if (!inView(x)) continue;
    const right = x + 9,
      y = -10.8 + Math.sin(i * 30.2) * 0.22;
    poly('#070e19', [x, y], [right, y], [right, y - 42], [x, y - 42]);
    strip(i % 3 ? '#243040' : '#1f2a3b', x, right - 0.1, y + 1.2, y);
    strip('#334050', x, right - 0.12, y, y - 0.25);
    strip(i % 4 ? '#111b2b' : '#0f1929', x, right - 0.12, y - 0.3, y - 3.4);
  }
}

function draw(ctx: Brush, view: ObserverProjection, scene: Skyline) {
  const { width, height, azimuth } = view;
  const edge = view.xy(azimuth, 0)?.[1] ?? height;
  const haze = ctx.createLinearGradient(0, edge - height * 0.4, 0, edge + 8);
  haze.addColorStop(0, 'rgba(27,50,80,0)');
  haze.addColorStop(0.7, 'rgba(58,78,117,.36)');
  haze.addColorStop(0.95, 'rgba(174,128,98,.41)');
  haze.addColorStop(1, 'rgba(191,142,109,.35)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, width, height);
  const pen = drawing(ctx, view);
  const near = (az: number) => Math.abs(((az - azimuth + 540) % 360) - 180) < 110;
  for (const row of scene) ridge(ctx, view, row);
  for (const row of scene) {
    for (const building of row.houses) if (near(building.left)) house(pen, row, building);
  }
  rooftop(pen, near);
}

interface SkylineLayer {
  canvas: HTMLCanvasElement;
  paint(city: string, view: ObserverProjection): void;
}

export function createSkyline(): SkylineLayer {
  const canvas = element('canvas', { class: 'observer-skyline', 'aria-hidden': 'true' });
  const ctx = canvas.getContext('2d');
  let previous = '',
    place = '',
    scene: Skyline = [];
  function paint(city: string, view: ObserverProjection) {
    const { width, height, top, bottom, azimuth, altitude, fov } = view;
    const scale = Math.min(window.devicePixelRatio, 2);
    const key = [city, width, height, top, bottom, azimuth, altitude, fov, scale].join('/');
    // The stars move throughout playback. The ground only moves with the camera.
    if (!ctx || key === previous) return;
    previous = key;
    if (place !== city) {
      place = city;
      scene = scenery(city);
    }
    if (
      canvas.width !== Math.round(width * scale) ||
      canvas.height !== Math.round(height * scale)
    ) {
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, width, height);
    draw(ctx, view, scene);
  }
  return { canvas, paint };
}
