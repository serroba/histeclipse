import { ancestry, isWithin, type Lineage, type TrackPoint } from '../../data/lineages';
import { elementAt } from '../../util/arrays';
import type { Loaded, Moment } from './lineagesTree';

export interface Subject {
  data: Loaded;
  node: Lineage;
}
export type Pair = readonly [Subject, Subject];
export function subject(data: Loaded, pbdb: number): Subject {
  const index = data.byPbdb.get(pbdb);
  if (index === undefined) throw new Error('Genus unavailable');
  return { data, node: elementAt(data.lineages.nodes, index) };
}
export function relatives(data: Loaded, picked: number): Pair {
  const tree = data.lineages;
  const first = data.genera.find((i) => isWithin(tree, i, picked)) ?? elementAt(data.genera, 0);
  const path = ancestry(tree, first);
  for (const group of path.slice(0, -1).reverse()) {
    const other = data.genera.find((i) => i !== first && isWithin(tree, i, group.index));
    if (other !== undefined)
      return [
        { data, node: elementAt(tree.nodes, first) },
        { data, node: elementAt(tree.nodes, other) },
      ];
  }
  throw new Error('No second genus available');
}
export function sharedGroup([a, b]: Pair): string {
  if (a.data !== b.data) {
    // Cross-tree choices are restricted to mammals and dinosaurs.
    return 'Amniota';
  }
  const common = ancestry(a.data.lineages, a.node.index).findLast((n) =>
    isWithin(b.data.lineages, b.node.index, n.index),
  );
  return elementAt(a.data.lineages.nodes, common?.index ?? 0).name;
}
export function bins({ node }: Subject): number[] {
  return [...new Set(node.track.map((p) => p.ma))].sort((a, b) => b - a);
}
export function pairSites(pair: Pair, ma: number): readonly TrackPoint[][] {
  return pair.map(({ data, node }) => {
    const step = data.lineages.stepMa;
    return node.track.filter((p) => p.ma === Math.round(ma / step) * step);
  });
}
export function pairMoment(pair: Pair, ma: number): Moment {
  const [a, b] = pair;
  const [first, second] = pairSites(pair, ma);
  const target = first?.length !== 0 || second?.length === 0 ? a : b;
  const site = target.node.track.findIndex(
    (p) => p.ma === Math.round(ma / target.data.lineages.stepMa) * target.data.lineages.stepMa,
  );
  return {
    data: target.data,
    picked: target.node.index,
    pickedPath: null,
    site: site < 0 ? undefined : site,
    at: ma,
    living: [],
  };
}
