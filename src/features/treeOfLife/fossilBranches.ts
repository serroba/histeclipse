import { ancestry, isWithin, type Lineage, type Lineages } from '../../data/lineages';
import { angularDistance } from '../../eclipses/visibility';
import { elementAt } from '../../util/arrays';

/** The deepest shared classification, including a tip itself for a single selection. */
export function commonBranch(lines: Lineages, nodes: readonly Lineage[]): Lineage {
  let shared = elementAt(lines.nodes, 0);
  for (const ancestor of ancestry(lines, nodes[0]?.index ?? 0)) {
    if (!nodes.every((n) => isWithin(lines, n.index, ancestor.index))) break;
    shared = ancestor;
  }
  return shared;
}

// Featured Hell Creek to Patagonia journey, in branching order. Require actual finds
// for all three before using this arrangement, whichever of the three was selected.
const CRETACEOUS = ['Triceratops', 'Tyrannosaurus', 'Carnotaurus'];

/**
 * A three-tip window onto the classification. Keep the selection and only offer
 * destinations with recorded sites in this interval (never a last-known location).
 */
export function fossilBranches(lines: Lineages, focus: Lineage, ma: number): Lineage[] {
  const bin = Math.round(ma / lines.stepMa) * lines.stepMa;
  const path = new Set(ancestry(lines, focus.index).map((n) => n.index));
  const peers = [];
  for (const node of lines.nodes) {
    const site = node.track.find((point) => point.ma === bin);
    if (!site || node.index === focus.index) continue;
    const depth = ancestry(lines, node.index).findLastIndex((n) => path.has(n.index));
    peers.push({ node, site, depth });
  }
  const here = focus.track.find((point) => point.ma === bin);
  if (here && lines.id === 'dinosaurs' && CRETACEOUS.includes(focus.name)) {
    const present = new Map(peers.map(({ node }) => [node.name, node]));
    present.set(focus.name, focus);
    const trio = CRETACEOUS.map((name) => present.get(name)).filter((node) => node !== undefined);
    if (trio.length === 3) return trio;
  }

  // Prefer a well-attested close relative, then range beyond the pair's branch.
  // Among equally distant branches, open up a different part of the globe.
  peers.sort((a, b) => b.depth - a.depth || b.site.finds - a.site.finds);
  const close = peers.shift();
  if (!close) return [focus];
  const others = peers.map((peer) => ({
    ...peer,
    distance: Math.min(
      angularDistance(peer.site, close.site),
      here ? angularDistance(peer.site, here) : Infinity,
    ),
  }));
  others.sort((a, b) => a.depth - b.depth || b.distance - a.distance);
  const far = others[0];
  if (!far) return [focus, close.node];
  const pair = commonBranch(lines, [close.node, far.node]);
  return isWithin(lines, focus.index, pair.index)
    ? [far.node, focus, close.node]
    : [focus, close.node, far.node];
}
