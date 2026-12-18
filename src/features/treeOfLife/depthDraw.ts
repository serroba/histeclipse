import { BAND_SYMBOLS, CHART } from '../../deepTime/chart';
import { fit, halo, PALETTE } from './lineagesTree';
import { projection, type Branch, type Camera, type Crown, type Pixel } from './depthLayout';

export interface Hit {
  x: number;
  y: number;
  index: number;
  ma?: number;
  node?: boolean;
}
type Pen = CanvasRenderingContext2D;
type Frame = ReturnType<typeof projection>;
interface Scene {
  crown: Crown;
  camera: Camera;
  at: number;
  path: Set<number>;
  picked: number;
  hover: number;
  sky: boolean;
}
const gold = '#ffd078';
function ink(b: Branch, scene: Scene) {
  if (scene.path.has(b.node.index)) return gold;
  if (scene.hover === b.node.index) return '#ffffff';
  return PALETTE[(b.sector + 1) % PALETTE.length] ?? '#7dc4df';
}

function disk(c: Pen, f: Frame, y: number, width: number, active: boolean) {
  const rx = f.radius,
    ry = rx * f.flat;
  c.beginPath();
  c.ellipse(width / 2, y, rx, ry, 0, 0, 2 * Math.PI);
  c.fillStyle = active ? 'rgba(64,211,222,0.115)' : 'rgba(98,143,200,0.025)';
  c.fill();
  c.lineWidth = active ? 1.4 : 0.8;
  c.strokeStyle = active ? 'rgba(112,244,245,0.76)' : 'rgba(149,184,224,0.22)';
  c.stroke();
  if (!active) return;
  c.beginPath();
  for (let i = -4; i <= 4; i++) {
    const u = i / 5,
      v = Math.sqrt(1 - u * u);
    c.moveTo(width / 2 + rx * u, y - ry * v);
    c.lineTo(width / 2 + rx * u, y + ry * v);
    c.moveTo(width / 2 - rx * v, y + ry * u);
    c.lineTo(width / 2 + rx * v, y + ry * u);
  }
  c.strokeStyle = 'rgba(104,229,239,0.14)';
  c.lineWidth = 0.7;
  c.stroke();
}

const periods = CHART.units.filter((u) => u.rank === 'Period');

function periodScale(c: Pen, f: Frame, scene: Scene, width: number, height: number) {
  const { oldest, youngest } = scene.crown;
  for (const unit of periods) {
    if (unit.top >= oldest || unit.base <= youngest) continue;
    const top = f.centreY(Math.max(unit.top, youngest)),
      bottom = f.centreY(Math.min(unit.base, oldest));
    if (unit.base < oldest) disk(c, f, bottom, width, false);
    const active = scene.at <= unit.base && (scene.at > unit.top || unit.top === 0);
    c.fillStyle = unit.colour;
    c.fillRect(6, top, active ? 6 : 3, Math.max(1, bottom - top - 1));
    const mid = (top + bottom) / 2;
    if (bottom - top < 16 || mid < 38 || mid > height - 18) continue;
    const text = width >= 560 ? unit.name : (BAND_SYMBOLS[unit.name] ?? unit.name);
    halo(c, text, 16, mid + 4, active ? '#ffffff' : '#b6cde2');
  }
}

/** Match the horizontal slider, but project each age onto the tree's central axis. */
function geology(c: Pen, f: Frame, scene: Scene, width: number, height: number) {
  const { oldest, youngest } = scene.crown;
  const y0 = f.centreY(youngest),
    y1 = f.centreY(oldest);
  for (const ma of [youngest, oldest]) {
    const y = f.centreY(ma);
    disk(c, f, y, width, false);
    halo(c, ma === 0 ? 'Today' : String(ma) + ' Ma', 8, y + (ma === youngest ? -6 : 14), '#afc4dc');
  }
  periodScale(c, f, scene, width, height);
  const y = f.centreY(scene.at);
  if (y >= y0 && y <= y1) {
    disk(c, f, y, width, true);
    c.fillStyle = '#84ffff';
    c.fillRect(2, y - 1, 13, 2);
  }
}

function backdrop(c: Pen, width: number, height: number) {
  const wash = c.createRadialGradient(
    width / 2,
    height * 0.48,
    0,
    width / 2,
    height * 0.48,
    Math.max(width, height) * 0.67,
  );
  wash.addColorStop(0, '#122b42');
  wash.addColorStop(1, '#040914');
  c.fillStyle = wash;
  c.fillRect(0, 0, width, height);
}

function bead(c: Pen, p: Pixel, r: number, colour: string) {
  const shine = c.createRadialGradient(p.x - r * 0.32, p.y - r * 0.35, 0, p.x, p.y, r);
  shine.addColorStop(0, '#fff');
  shine.addColorStop(0.44, colour);
  shine.addColorStop(1, colour + '88');
  c.fillStyle = shine;
  c.beginPath();
  c.arc(p.x, p.y, r, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#051222';
  c.lineWidth = 0.9;
  c.stroke();
}

function limb(c: Pen, f: Frame, b: Branch, scene: Scene, hits: Hit[]) {
  const p = f.project(b),
    index = b.node.index;
  const selected = scene.path.has(index),
    colour = ink(b, scene);
  const lit = selected || scene.hover === index;
  c.strokeStyle = colour;
  c.lineCap = 'round';
  if (b.parent) {
    const parent = f.project(b.parent);
    c.globalAlpha = lit ? 1 : scene.sky ? 0.72 : 0.48;
    c.lineWidth = lit ? 3 : 1.25;
    c.beginPath();
    c.moveTo(parent.x, parent.y);
    const dy = (p.y - parent.y) * 0.54;
    c.bezierCurveTo(parent.x, parent.y + dy, p.x, p.y - dy, p.x, p.y);
    // Follow the same cubic as the ink, leaving priority to visible nodes.
    const steps = Math.ceil(Math.hypot(p.x - parent.x, p.y - parent.y) / 6);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const u = t * t * (3 - 2 * t);
      hits.push({
        index,
        x: parent.x + (p.x - parent.x) * u,
        y: parent.y + (p.y - parent.y) * u + 3 * t * (1 - t) * (1 - 2 * t) * dy,
      });
    }
    c.stroke();
  }
  c.globalAlpha = 1;
  if (!b.bins.length) {
    hits.push({ ...p, index, node: true });
    c.beginPath();
    c.arc(p.x, p.y, lit ? 4 : 2.5, 0, 2 * Math.PI);
    c.fillStyle = '#071322';
    c.fill();
    c.lineWidth = 1.3;
    c.stroke();
    return;
  }
  fossils(c, f, b, scene, hits, lit);
}
function fossils(c: Pen, f: Frame, b: Branch, scene: Scene, hits: Hit[], lit: boolean) {
  const p = f.project(b),
    index = b.node.index,
    colour = ink(b, scene);
  const top = f.project({ ...b, ma: b.node.last });
  c.globalAlpha = lit ? 1 : 0.68;
  c.lineWidth = lit ? 2.6 : 1.4;
  c.beginPath();
  c.moveTo(p.x, p.y);
  c.lineTo(top.x, top.y);
  c.stroke();
  c.globalAlpha = 1;
  hits.push({ ...top, index });
  const from = Math.min(top.y, p.y),
    to = Math.max(top.y, p.y);
  for (let y = from; y <= to; y += 10) hits.push({ index, x: p.x, y });
  for (const ma of b.bins) {
    const pin = f.project({ ...b, ma });
    if (ma > b.node.first || ma < b.node.last) {
      c.setLineDash([2, 3]);
      c.beginPath();
      c.moveTo(p.x, ma > b.node.first ? p.y : top.y);
      c.lineTo(pin.x, pin.y);
      c.stroke();
      c.setLineDash([]);
    }
    bead(c, pin, lit ? 6 : 3.7, colour);
    hits.push({ ...pin, index, ma });
  }
  if (scene.at <= b.node.first && scene.at >= b.node.last) {
    const cut = f.project({ ...b, ma: scene.at });
    c.beginPath();
    c.arc(cut.x, cut.y, lit ? 7 : 4.7, 0, Math.PI * 2);
    c.strokeStyle = lit ? gold : '#8ff6f7';
    c.lineWidth = 1.4;
    c.stroke();
  }
}

function labels(c: Pen, f: Frame, scene: Scene, width: number, height: number, hits: Hit[]) {
  const occupied: { x: number; y: number; w: number }[] = [];
  const priority = (b: Branch) =>
    b.node.index === scene.hover ? 2 : b.node.index === scene.picked ? 1 : 0;
  const tips = [...scene.crown.tips].sort((a, b) => priority(b) - priority(a));
  for (const b of tips) {
    const p = f.project({ ...b, ma: b.node.last });
    if (p.x < 0 || p.x > width || p.y < 0 || p.y > height) continue;
    const primary = priority(b) > 0;
    c.font = primary ? 'bold 13px system-ui' : '11px system-ui';
    const w = c.measureText(b.node.name).width;
    const x = Math.max(6, Math.min(width - w - 6, p.x - w / 2));
    const y = Math.max(36, p.y - 10);
    if (!primary && occupied.length >= (width < 500 ? 5 : 10)) break;
    if (occupied.some((a) => Math.abs(y - a.y) < 18 && x < a.x + a.w + 9 && x + w + 9 > a.x))
      continue;
    occupied.push({ x, y, w });
    halo(c, b.node.name, x, y, primary ? ink(b, scene) : '#d4e3f2');
    for (let i = 0; i < w; i += 9) hits.push({ x: x + i, y: y - 5, index: b.node.index });
  }
}

export function drawDepth(canvas: HTMLCanvasElement, scene: Scene): Hit[] {
  const c = fit(canvas);
  if (!c) throw new Error('Canvas unavailable');
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  const f = projection(scene.crown, scene.camera, width, height);
  const hits: Hit[] = [];
  if (scene.sky) c.clearRect(0, 0, width, height);
  else backdrop(c, width, height);
  c.font = '11px system-ui';
  geology(c, f, scene, width, height);
  const order = scene.crown.branches.map((b) => ({ b, depth: f.project(b).depth }));
  order.sort(
    (a, b) =>
      Number(scene.path.has(a.b.node.index)) - Number(scene.path.has(b.b.node.index)) ||
      a.depth - b.depth,
  );
  for (const { b } of order) limb(c, f, b, scene, hits);
  labels(c, f, scene, width, height, hits);
  return hits;
}

export function nearestHit(hits: readonly Hit[], x: number, y: number): Hit | undefined {
  let best: Hit | undefined;
  let distance = 13;
  for (const hit of hits) {
    const score =
      Math.hypot(hit.x - x, hit.y - y) - (hit.node === true || hit.ma !== undefined ? 4 : 0);
    if (score <= distance) {
      distance = score;
      best = hit;
    }
  }
  return best;
}
