/**
 * When DNA dates a lineage (`public/data/life-stories/dated-<group>.json`), by the pipeline's
 * `life_dated`: in a family tree built from living animals' DNA, and dated, the split of its line
 * from its nearest relatives in the tree (the stem), and the first branching of its kinds there
 * (the crown), each with the range holding 95% of the study's estimates. A study may date its
 * tree more than one way; each is a view of its own, told beside the others and beside the
 * fossils, none merged.
 */

import * as v from 'valibot';

import { HEADER, UNITS } from '../../data/header';
import type { LifeData, LifeGroup, LifeNode } from '../../data/lifeStories';
import { getJson, type Fetch } from '../../util/fetchJson';
import { column } from '../../util/column';

/** The groups that have such a file. */
export const DATED_GROUPS: readonly LifeGroup[] = ['mammals'];

const Count = v.pipe(v.number(), v.integer(), v.minValue(0));
const Ma = v.pipe(v.number(), v.minValue(0));
/** A height and the range holding 95% of the estimates: [Ma, from, to]. */
const Dating = v.pipe(
  v.tuple([column('ma', Ma), column('from', Ma), column('to', Ma)]),
  v.check(([ma, from, to]) => from <= ma && ma <= to, 'a date lies within its range'),
);

const ViewSchema = v.pipe(
  v.strictObject({
    /** Whose dating, in a few words, a link to the study: "[Upham et al. 2019, node-dated](upham2019)". */
    name: v.pipe(v.string(), v.minLength(1)),
    /** What was dated and how, in a sentence. */
    how: v.pipe(v.string(), v.minLength(1)),
    /** The lineages it dates, by their numbers in the group's stories. */
    pbdb: v.array(Count),
    /** The lineage holding each one's nearest relatives in the tree; null where none is held. */
    sister: v.array(v.nullable(Count)),
    /** When its line split from them; null where only the tree's outgroup lies beyond. */
    stem: v.array(v.nullable(Dating)),
    /** When its kinds in the tree first branched; null where the tree holds one of them. */
    crown: v.array(v.nullable(Dating)),
  }),
  v.check(
    (view) =>
      [view.sister, view.stem, view.crown].every((each) => each.length === view.pbdb.length),
    'every column has a value for each lineage',
  ),
  v.check(
    (view) => view.stem.every((stem, at) => stem !== null || view.crown[at] !== null),
    'each lineage has a stem or a crown',
  ),
);

/** The file's contract, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const DatedSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.optional(UNITS),
  source: v.pipe(v.string(), v.url()),
  id: v.pipe(v.string(), v.minLength(1)),
  views: v.pipe(v.array(ViewSchema), v.minLength(1)),
});

export type LifeDated = v.InferOutput<typeof DatedSchema>;
export type DatedRange = readonly [number, number, number];

export async function loadLifeDated(url: string, fetchJson: Fetch): Promise<LifeDated> {
  return getJson(fetchJson, url, DatedSchema);
}

/** One view's dating of a lineage: whose it is, the split, the branching, and the relatives. */
export interface Reading {
  readonly name: string;
  readonly how: string;
  readonly stem: DatedRange | null;
  readonly crown: DatedRange | null;
  /** The lineage holding its nearest relatives in the tree, if the stories hold it. */
  readonly sister: LifeNode | null;
}

/** Each view's dating of a lineage, in the file's order; none where no view dates it. */
export function readingsOf(dated: LifeDated, data: LifeData, node: LifeNode): Reading[] {
  if (dated.id !== data.id) return [];
  const byNumber = new Map(data.nodes.map((each) => [each.pbdb, each]));
  return dated.views.flatMap((view) => {
    const at = view.pbdb.indexOf(node.pbdb);
    if (at < 0) return [];
    const sister = view.sister[at] ?? null;
    return [
      {
        name: view.name,
        how: view.how,
        stem: view.stem[at] ?? null,
        crown: view.crown[at] ?? null,
        sister: sister === null ? null : (byNumber.get(sister) ?? null),
      },
    ];
  });
}

/** A date as a reader is told it: whole millions past ten, one decimal below. */
export function said(ma: number): string {
  return ma >= 10 ? String(Math.round(ma)) : ma.toFixed(1).replace(/\.0$/, '');
}

/** How the fossils' oldest finds stand against a view's split: before, within or after its range. */
export type Standing = 'before' | 'within' | 'after';

export function standingOf(oldest: number, stem: DatedRange): Standing {
  const [, from, to] = stem;
  if (oldest > to) return 'before';
  return oldest < from ? 'after' : 'within';
}

/** Whether `ancestor` is `node` or holds it. */
export function holds(data: LifeData, ancestor: LifeNode, node: LifeNode): boolean {
  for (let at: LifeNode | undefined = node; at !== undefined; at = data.nodes[at.parent]) {
    if (at.index === ancestor.index) return true;
  }
  return false;
}
