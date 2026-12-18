import { ancestry, isGenus, type Lineage, type Lineages } from '../../data/lineages';
import { elementAt } from '../../util/arrays';

export interface Point {
  x: number;
  z: number;
  ma: number;
}
export interface Branch extends Point {
  node: Lineage;
  parent: Branch | null;
  sector: number;
  bins: readonly number[];
}
export interface Crown {
  root: Lineage;
  branches: Branch[];
  tips: Branch[];
  total: number;
  oldest: number;
  youngest: number;
}
export interface Camera {
  yaw: number;
  tilt: number;
  zoom: number;
}
export interface Pixel {
  x: number;
  y: number;
  depth: number;
}

const LIMIT = 48;

/** Keep a family together. A higher taxon opens an overview of that taxon. */
function rootFor(tree: Lineages, picked: number): Lineage {
  const node = elementAt(tree.nodes, Math.max(0, picked));
  if (!isGenus(node)) return node;
  const path = ancestry(tree, node.index);
  return (
    path.findLast((n) => n.rank === 'family') ??
    path.findLast((n) => n.children.length > 1) ??
    path[0] ??
    node
  );
}

/** Evenly sample the ordered leaves of a large clade, retaining the selected genus. */
function sample(leaves: Lineage[], picked: number): Lineage[] {
  if (leaves.length <= LIMIT) return leaves;
  const indices = Array.from({ length: LIMIT }, (_, i) => Math.floor((i * leaves.length) / LIMIT));
  const selected = leaves.findIndex((n) => n.index === picked);
  if (selected >= 0 && !indices.includes(selected))
    indices[Math.min(LIMIT - 1, Math.floor((selected * LIMIT) / leaves.length))] = selected;
  return indices.map((i) => elementAt(leaves, i));
}

/** The broad view keeps the chosen genus in the sample even when its family is collapsed. */
export function crownOf(tree: Lineages, picked: number, whole = false): Crown {
  const root = rootFor(tree, whole ? -1 : picked);
  const leaves: Lineage[] = [];
  function visit(node: Lineage): void {
    if (isGenus(node)) leaves.push(node);
    for (const index of node.children) visit(elementAt(tree.nodes, index));
  }
  visit(root);
  const shown = sample(leaves, picked);
  const positions = new Map<number, number[]>();
  shown.forEach((leaf, i) => {
    for (const node of ancestry(tree, leaf.index)) {
      const group = positions.get(node.index) ?? [];
      group.push(i);
      positions.set(node.index, group);
    }
  });
  const branches: Branch[] = [];
  const tips: Branch[] = [];
  function place(node: Lineage, parent: Branch | null, level: number, sector: number): void {
    const members = positions.get(node.index);
    if (!members) return;
    const mid = (elementAt(members, 0) + elementAt(members, members.length - 1)) / 2;
    const angle = (2 * Math.PI * (mid + 0.5)) / shown.length;
    const radius = isGenus(node) ? 0.77 + 0.19 * Math.cos(mid * 2.4) : 1 - Math.pow(0.79, level);
    const bins = [...new Set(node.track.map((p) => p.ma))];
    const branch = {
      node,
      parent,
      sector,
      x: radius * Math.cos(angle),
      z: radius * Math.sin(angle),
      ma: node.first,
      bins,
    };
    branches.push(branch);
    if (isGenus(node)) tips.push(branch);
    node.children.forEach((child, i) => {
      place(elementAt(tree.nodes, child), branch, level + 1, level === 0 ? i : sector);
    });
  }
  place(root, null, 0, 0);
  const bins = tips.flatMap((t) => t.bins);
  const oldest = Math.min(540, Math.ceil(Math.max(root.first, ...bins) / 5) * 5);
  const youngest = Math.max(0, Math.floor(Math.min(root.last, ...bins) / 5) * 5);
  return {
    root,
    branches,
    tips,
    total: leaves.length,
    oldest: Math.max(oldest, youngest + 5),
    youngest,
  };
}

export function pathTo(tree: Lineages, picked: number): Set<number> {
  return new Set(picked < 0 ? [] : ancestry(tree, picked).map((n) => n.index));
}

/** Orthographic camera. Time is the vertical axis. The other two axes distribute relatives. */
export function projection(
  crown: Pick<Crown, 'oldest' | 'youngest'>,
  camera: Camera,
  width: number,
  height: number,
): {
  project: (point: Point) => Pixel;
  radius: number;
  flat: number;
  centreY: (ma: number) => number;
} {
  const { yaw, tilt, zoom } = camera;
  const radius = Math.min(width * 0.415, height * 0.44) * zoom;
  const rise = height * 0.6 * zoom * Math.cos(tilt);
  const centre = (crown.oldest + crown.youngest) / 2;
  const scale = rise / (crown.oldest - crown.youngest);
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw);
  const project = ({ x, z, ma }: Point): Pixel => {
    const away = (x * sin + z * cos) * radius;
    return {
      x: width / 2 + radius * (x * cos - z * sin),
      y: height / 2 + (ma - centre) * scale + away * Math.sin(tilt),
      depth: away * Math.cos(tilt) + (centre - ma) * scale * Math.tan(tilt),
    };
  };
  return {
    project,
    radius,
    flat: Math.sin(tilt),
    centreY: (ma: number) => height / 2 + (ma - centre) * scale,
  };
}
