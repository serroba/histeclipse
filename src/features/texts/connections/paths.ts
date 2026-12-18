import type { Graph, Vertex, Link } from './graph';
import { searchMeaning, type PassageVectors } from '../../../text/meaning';
import type { Passage } from '../../../text/passages';

/** Breadth first. Only follow author credits at endpoints, so a homonym cannot create a shortcut. */
function walk(start: Vertex, papersOnly: boolean, stop?: Vertex) {
  const parents = new Map<Vertex, Vertex>([[start, start]]);
  const queue = [start];
  for (const node of queue) {
    if (node === stop) break;
    for (const { to, relation } of node.links) {
      if (parents.has(to) || relation === 'reading' || relation === 'similar') continue;

      if (to.kind === 'Author' && to !== stop) continue;
      if (papersOnly && (relation === 'layer' || to.kind === 'Source' || node.kind === 'Source'))
        continue;
      parents.set(to, node);
      queue.push(to);
    }
  }
  return parents;
}

function trace(parents: Map<Vertex, Vertex>, end: Vertex): Vertex[] {
  if (!parents.has(end)) return [];
  const path = [end];
  let node = end;
  while (parents.get(node) !== node) {
    const prev = parents.get(node);
    if (!prev) return [];
    path.push(prev);
    node = prev;
  }
  return path.reverse();
}

export function route(start: Vertex, end: Vertex, papersOnly: boolean): Vertex[] {
  return trace(walk(start, papersOnly, end), end);
}

/** Choose among actual, multi-step paths between topics, without brittle hard-coded tours. */
export function surprise(graph: Graph, random = Math.random): Vertex[] {
  const topics = Array.from(graph.values()).filter((n) => n.kind === 'Topic');
  const offset = Math.floor(random() * topics.length);
  for (const from of [...topics.slice(offset), ...topics.slice(0, offset)]) {
    const parents = walk(from, true);
    const paths = topics
      .map((t) => trace(parents, t))
      .filter((p) => p.length >= 5 && p.length <= 9);
    const choice = paths[Math.floor(random() * paths.length)];
    if (choice) return choice;
  }
  return [];
}

export function similar(
  graph: Graph,
  passages: readonly Passage[],
  vectors: PassageVectors,
  node: Vertex,
): Link[] {
  const { dims, ids, scale } = vectors.index;
  const row = ids.indexOf(node.id);
  if (row < 0) return [];
  const query = Float32Array.from(
    vectors.rows.subarray(row * dims, (row + 1) * dims),
    (v) => v / scale,
  );
  const found: Link[] = [];
  for (const { passage, score } of searchMeaning(vectors, passages, query, 12)) {
    const to = graph.get(passage.id);
    if (!to || to === node || node.links.some((l) => l.to === to) || score < 0.6) continue;
    found.push({ to, relation: 'similar', label: 'Similar text' });
  }
  return found.slice(0, 4);
}

export const MODES = ['Universe', 'Evidence', 'People', 'Time'] as const;
export type Mode = (typeof MODES)[number];
export interface Branch {
  link: Link;
  leaves: Link[];
}
function priority(link: Link): number {
  const { to, relation } = link;
  if (relation === 'reading') return -1;
  if (relation === 'similar') return 100;
  if (to.kind === 'Topic' || to.kind === 'Event') return 40;
  if (to.id.startsWith('story:')) return 35;
  if (to.kind === 'Paper')
    return 10 + Math.min(18, to.links.filter((l) => l.relation === 'citation').length * 3);
  if (to.kind === 'Author') return 16;
  if (to.kind === 'Source') return 9;
  return 6;
}

export function branches(node: Vertex, mode: Mode, related: Link[] = []): Branch[] {
  const list: Branch[] = [];
  const wanted = mode === 'People' ? 'Author' : mode === 'Time' ? 'date' : null;
  const fits = (item: Vertex) =>
    wanted === 'date' ? item.date !== undefined : item.kind === wanted;
  for (const link of [...node.links, ...related]) {
    if (mode === 'Evidence' && link.relation !== 'citation') continue;
    const leaves = link.to.links.filter(
      (l) =>
        l.to !== node &&
        l.relation !== 'reading' &&
        (mode !== 'Evidence' || l.relation === 'citation') &&
        (wanted === null || fits(l.to)),
    );
    if (
      wanted !== null &&
      !fits(link.to) &&
      !leaves.length &&
      !(mode === 'People' && node.kind === 'Author')
    )
      continue;
    leaves.sort((a, b) => priority(b) - priority(a));
    list.push({ link, leaves });
  }
  return list.sort((a, b) => priority(b.link) - priority(a.link));
}

export function dates(list: Branch[]): Vertex[] {
  const all = new Set<Vertex>();
  for (const { link, leaves } of list) {
    if (link.to.date) all.add(link.to);
    for (const leaf of leaves) if (leaf.to.date) all.add(leaf.to);
  }
  return Array.from(all).sort((a, b) => (a.date?.value ?? 0) - (b.date?.value ?? 0));
}
