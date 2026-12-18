import type { Kind, Vertex } from './graph';
import { project, type Scene, type Line, type Camera, type Pixel } from './layout';

type Pen = CanvasRenderingContext2D;
export const colors: Record<Kind, string> = {
  Topic: '#69e3ec',
  View: '#a8c7ff',
  Event: '#ff9989',
  Paper: '#ffce85',
  Source: '#80e7b0',
  Author: '#c8acff',
};

function circle(pen: Pen, x: number, y: number, r: number) {
  pen.beginPath();
  pen.arc(x, y, r, 0, Math.PI * 2);
}

/** Deterministic stars, shifted slightly as the camera turns. */
function sky(pen: Pen, w: number, h: number, camera: Camera) {
  for (let i = 1; i < Math.floor((w * h) / 650); i++) {
    const a = (i * 0.618033989 + camera.yaw * 0.012 * (i % 5)) % 1;
    const b = (i * i * 0.414213562 + camera.tilt * 0.03 * (i % 3)) % 1;
    pen.globalAlpha = 0.15 + (i % 7) * 0.075;
    pen.fillStyle = i % 3 ? '#a5bcea' : '#f6f9ff';
    const r = i % 23 === 0 ? 1.8 : 1;
    pen.fillRect(w * ((a + 1) % 1), h * ((b + 1) % 1), r, r);
  }
  pen.globalAlpha = 1;
}
function orb(pen: Pen, point: Pixel, lit: boolean) {
  const { x, y, site } = point;
  const c = colors[site.node.kind];
  const r = radius(point);
  const halo = pen.createRadialGradient(x, y, r * 0.7, x, y, r * 4.5);
  halo.addColorStop(0, c + (lit ? '90' : '56'));
  halo.addColorStop(0.34, c + '26');
  halo.addColorStop(1, c + '00');
  pen.fillStyle = halo;
  pen.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
  if (lit || site.level === 0) {
    pen.strokeStyle = c + '88';
    pen.lineWidth = 1;
    circle(pen, x, y, r + 5);
    pen.stroke();
    pen.strokeStyle = c + '44';
    circle(pen, x, y, r + 10);
    pen.stroke();
  }
  const ball = pen.createRadialGradient(x - r * 0.35, y - r * 0.42, 0, x, y, r);
  ball.addColorStop(0, '#ffffff');
  ball.addColorStop(0.48, c);
  ball.addColorStop(1, c + '66');
  pen.fillStyle = ball;
  circle(pen, x, y, r);
  pen.fill();
  pen.strokeStyle = c;
  pen.lineWidth = 0.85;
  pen.stroke();
}

function radius({ site, size }: Pixel) {
  return (site.level === 0 ? 16 : site.level === 1 ? 7 : 3.3) * Math.sqrt(size);
}
function wire(pen: Pen, a: Pixel, b: Pixel, line: Line, active: boolean) {
  const { x, y } = a;
  const gradient = pen.createLinearGradient(x, y, b.x, b.y);
  const alpha = active ? 'ff' : b.site.level === 2 ? '58' : 'a0';
  gradient.addColorStop(0, colors[line.from.kind] + alpha);
  gradient.addColorStop(1, colors[line.to.kind] + alpha);
  pen.strokeStyle = gradient;
  pen.lineWidth = active ? 2 : b.site.level === 2 ? 0.85 : 1.3;
  if (line.type === 'similar') pen.setLineDash([1.5, 4]);
  if (line.type === 'reading' || line.type === 'layer') pen.setLineDash([6, 5]);
  pen.beginPath();
  pen.moveTo(x, y);
  pen.quadraticCurveTo(
    (x + b.x) * 0.5 + (b.y - y) * 0.075,
    (y + b.y) * 0.5 - (b.x - x) * 0.075,
    b.x,
    b.y,
  );
  pen.stroke();
  pen.setLineDash([]);
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
function overlaps(a: Box, b: Box) {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 4 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + 3;
}
function label(pen: Pen, point: Pixel, taken: Box[], w: number, h: number, lit: boolean) {
  const { site, x, y } = point;

  const center = site.level === 0;
  const size = center ? 16 : site.level === 1 ? 13 : 11;
  pen.font = (center ? '650 ' : '500 ') + String(size) + 'px system-ui';
  const limit = Math.min(w * 0.49, center ? 255 : lit ? 235 : 155);
  const prefix = site.caption !== undefined ? site.caption + ' · ' : '';
  let title = prefix + site.node.title;
  while (title.length > 3 && pen.measureText(title).width > limit) title = title.slice(0, -2) + '…';
  const width = pen.measureText(title).width + 12;
  const cx = Math.min(w - width / 2 - 2, Math.max(width / 2 + 2, x));
  const space = radius(point) + (center ? 25 : 16);
  const boxes = [1, -1].map((sign) => ({ x: cx, y: y + space * sign, w: width, h: size + 7 }));
  const box = boxes.find(
    (b) => b.y > b.h / 2 && b.y < h - b.h / 2 && !taken.some((t) => overlaps(t, b)),
  );
  if (!box) return;
  point.label = box;
  taken.push(box);
  pen.fillStyle = 'rgba(6,14,30,.85)';
  pen.beginPath();
  pen.roundRect(box.x - box.w / 2, box.y - box.h / 2, box.w, box.h, 6);
  pen.fill();
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillStyle = center || lit ? '#ffffff' : site.level === 1 ? '#e0ebff' : '#9aafcc';
  pen.fillText(title, box.x, box.y);
}

export function draw(
  canvas: HTMLCanvasElement,
  scene: Scene,
  camera: Camera,
  hover: Vertex | undefined,
  offset: { x: number; y: number },
): Pixel[] {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  const ratio = Math.min(window.devicePixelRatio, 2);
  if (!w || !h) return [];
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  const pen = canvas.getContext('2d');
  if (!pen) return [];
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  pen.clearRect(0, 0, w, h);
  sky(pen, w, h, camera);
  const pixels = scene.sites.map((s) => project(s, camera, w, h)).sort((a, b) => a.size - b.size);
  for (const p of pixels) {
    p.x += offset.x;
    p.y += offset.y;
  }
  const mapped = new Map(pixels.map((p) => [p.site.node, p]));
  for (const line of scene.lines) {
    const a = mapped.get(line.from),
      b = mapped.get(line.to);
    if (a && b) wire(pen, a, b, line, line.from === hover || line.to === hover);
  }
  for (const p of pixels) orb(pen, p, p.site.node === hover);
  const taken = pixels.map((p) => ({ x: p.x, y: p.y, w: radius(p) * 2, h: radius(p) * 2 }));
  captions(pen, pixels, hover, taken, w, h);
  return pixels;
}

function captions(
  pen: Pen,
  pixels: Pixel[],
  hover: Vertex | undefined,
  taken: Box[],
  w: number,
  h: number,
) {
  const rank = (p: Pixel) => (p.site.node === hover ? -1 : p.site.level);
  for (const p of [...pixels].sort((a, b) => rank(a) - rank(b)))
    if (p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h)
      label(pen, p, taken, w, h, p.site.node === hover);
}
