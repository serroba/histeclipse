import type { Link, Relation, Vertex } from './graph';
import type { Branch } from './paths';

export interface Point {
  x: number;
  y: number;
  z: number;
}
export interface Site extends Point {
  node: Vertex;
  level: number;
  caption?: string;
}
export interface Line {
  from: Vertex;
  to: Vertex;
  type: Relation;
  reason: string;
}
export interface Scene {
  sites: Site[];
  lines: Line[];
  focus: Vertex;
}
export interface Camera {
  yaw: number;
  tilt: number;
  zoom: number;
}
export interface Pixel {
  x: number;
  y: number;
  size: number;
  site: Site;
  label?: { x: number; y: number; w: number; h: number };
}

function spoke(angle: number, radius: number, depth: number): Point {
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius, z: depth };
}
function join(from: Vertex, { to, relation, label }: Link): Line {
  return { from, to, type: relation, reason: label };
}

/** Place the neighbourhood on two staggered shells. A shared study occupies just one spot. */
export function neighbourhood(focus: Vertex, list: Branch[]): Scene {
  const scene: Scene = { focus, sites: [{ node: focus, x: 0, y: 0, z: 0, level: 0 }], lines: [] };
  const selected = new Set([focus, ...list.map((b) => b.link.to)]);
  const step = (Math.PI * 2) / Math.max(1, list.length);
  for (const [i, { link }] of list.entries()) {
    scene.sites.push({
      node: link.to,
      level: 1,
      ...spoke(i * step - 1.13, 0.6, 0.25 * Math.sin(2.4 * i)),
    });
    scene.lines.push(join(focus, link));
  }
  for (const [i, { link, leaves }] of list.entries()) {
    const next = leaves.filter((l) => l.to !== focus).slice(0, 4);
    for (const [j, leaf] of next.entries()) {
      if (!selected.has(leaf.to)) {
        selected.add(leaf.to);
        const angle = i * step - 1.13 + (j - (next.length - 1) / 2) * Math.min(0.25, step / 5);
        scene.sites.push({
          node: leaf.to,
          level: 2,
          ...spoke(angle, 0.88, 0.38 * Math.cos(i + j * 2.1)),
        });
      }
      if (!scene.lines.some((l) => l.from === leaf.to && l.to === link.to))
        scene.lines.push(join(link.to, leaf));
    }
  }
  return scene;
}

export function journey(focus: Vertex, path: Vertex[]): Scene {
  const scene: Scene = { focus, sites: [], lines: [] };
  const start = Math.max(0, Math.min(path.length - 7, path.indexOf(focus) - 3));
  const shown = path.slice(start, start + 7);
  for (const [i, node] of shown.entries()) {
    const part = i / Math.max(1, shown.length - 1);
    const level = node === focus ? 0 : 1;
    scene.sites.push({
      node,
      level,
      x: (part - 0.5) * 1.56,
      y: Math.sin(i * 2.5 - 0.6) * 0.42,
      z: level === 0 ? 0.3 : -0.2,
      caption: String(start + i + 1),
    });
    const prev = shown[i - 1];
    const link = prev?.links.find((l) => l.to === node);
    if (prev && link) scene.lines.push(join(prev, link));
  }
  return scene;
}

/** Order dated views by their actual start, keeping the source between a view and its neighbour. */
export function timeline(focus: Vertex, list: Branch[], dates: Vertex[]): Scene {
  const scene: Scene = {
    focus,
    sites: [{ node: focus, x: 0, y: -0.48, z: 0, level: 0 }],
    lines: [],
  };
  const placed = new Set([focus, ...dates]);
  for (const [i, node] of dates.entries()) {
    const x = dates.length === 1 ? 0 : (i / (dates.length - 1) - 0.5) * 1.52;
    scene.sites.push({
      node,
      x,
      y: 0.49,
      z: (i % 2) * 0.24,
      level: 1,
      caption: node.date?.label ?? '',
    });

    const direct = focus.links.find((l) => l.to === node);
    if (direct) {
      scene.lines.push(join(focus, direct));
      continue;
    }
    const via = list.find((b) => b.leaves.some((l) => l.to === node));
    const last = via?.leaves.find((l) => l.to === node);
    if (!via || !last) continue;
    const mid = via.link.to;
    if (!placed.has(mid)) {
      placed.add(mid);
      scene.sites.push({ node: mid, x: x * 0.82, y: 0, z: -0.2, level: 2 });
      scene.lines.push(join(focus, via.link));
    }
    scene.lines.push(join(mid, last));
  }
  return scene;
}

export function project(site: Site, camera: Camera, w: number, h: number): Pixel {
  const { yaw, tilt, zoom } = camera;
  const x = site.x * Math.cos(yaw) - site.z * Math.sin(yaw);
  const z = site.x * Math.sin(yaw) + site.z * Math.cos(yaw);
  const y = site.y * Math.cos(tilt) - z * Math.sin(tilt);
  const depth = site.y * Math.sin(tilt) + z * Math.cos(tilt);
  const k = (zoom * 3.8) / (3.8 - depth);
  return { site, x: w * 0.5 + x * k * w * 0.48, y: h * 0.48 + y * k * h * 0.48, size: k };
}
