/**
 * What DNA says of where a lineage arose and when it reached other lands
 * (`public/data/life-stories/spread.json`), by the pipeline's `life_spread`: the moments each
 * study states, kept by hand, each placed where its land lay then. A story's fossils are where
 * its kinds were found; this is where the family trees of living animals say its line went.
 * Each study is a view of its own: they date the same branch differently.
 */

import * as v from 'valibot';
import { plainText } from '../../util/citeMarkup';

import { HEADER } from '../../data/header';
import type { LifeData, LifeGroup, LifeNode } from '../../data/lifeStories';
import { getJson, type Fetch } from '../../util/fetchJson';
import { column } from '../../util/column';

const Place = v.tuple([
  column('latitude', v.pipe(v.number(), v.minValue(-90), v.maxValue(90))),
  column('longitude', v.pipe(v.number(), v.minValue(-180), v.maxValue(180))),
]);
const Text = v.pipe(v.string(), v.minLength(1));
const Number_ = v.pipe(v.number(), v.integer(), v.minValue(0));

const MomentSchema = v.strictObject({
  ma: v.pipe(v.number(), v.minValue(0)),
  /** The branch it is of: its number in the group's story file. */
  pbdb: Number_,
  title: Text,
  text: Text,
  /** The land it happened in, and where that land lay then; null if the study names none. */
  at: v.nullable(Text),
  place: v.nullable(Place),
  /** The lands its line reached from there. */
  to: v.array(v.strictObject({ land: Text, place: Place })),
});

export const SpreadSchema = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  stepMa: v.pipe(v.number(), v.gtValue(0)),
  lineages: v.array(
    v.strictObject({
      group: Text,
      pbdb: Number_,
      title: Text,
      views: v.pipe(
        v.array(
          v.strictObject({
            source: Text,
            name: Text,
            how: Text,
            moments: v.pipe(v.array(MomentSchema), v.minLength(1)),
            notes: v.array(Text),
          }),
        ),
        v.minLength(1),
      ),
    }),
  ),
});

export type LifeSpread = v.InferOutput<typeof SpreadSchema>;
export type SpreadLineage = LifeSpread['lineages'][number];
type SpreadView = SpreadLineage['views'][number];
export type SpreadMoment = SpreadView['moments'][number];

export async function loadLifeSpread(url: string, fetchJson: Fetch): Promise<LifeSpread> {
  return getJson(fetchJson, url, SpreadSchema);
}

/** Whether `node` is the lineage numbered `pbdb`, or within it. */
function within(data: LifeData, node: LifeNode, pbdb: number): boolean {
  for (let at: LifeNode | undefined = node; at !== undefined; at = data.nodes[at.parent]) {
    if (at.pbdb === pbdb) return true;
  }
  return false;
}

/**
 * The spread told beside a story: that of the story's own lineage, of one it is within (the
 * crows' story is told with the perching birds'), or of one within it. None for most.
 */
export function spreadOf(
  spread: LifeSpread,
  group: LifeGroup,
  data: LifeData,
  clade: LifeNode,
): SpreadLineage | null {
  return (
    spread.lineages.find((lineage) => {
      if (lineage.group !== group) return false;
      const own = data.nodes.find((node) => node.pbdb === lineage.pbdb);
      return own !== undefined && (within(data, clade, own.pbdb) || within(data, own, clade.pbdb));
    }) ?? null
  );
}

/** A way a line went, to draw on the globe at its moment. */
export interface Route {
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
  /** The land reached, and what is said of the way there. */
  readonly land: string;
  readonly title: string;
  /** Whose tellings it is. */
  readonly views: readonly string[];
}

/** The step a moment falls in: the map's age it is drawn on. */
export function stepOf(ma: number, stepMa: number): number {
  return Math.round(ma / stepMa) * stepMa;
}

/**
 * The ways the lineage's lines went in the step of `ma`. Ways between the same two places are
 * drawn as one, said of each moment and study that tells of it.
 */
export function routesAt(lineage: SpreadLineage, ma: number, stepMa: number): Route[] {
  const step = stepOf(ma, stepMa);
  const ways = new Map<string, Route>();
  for (const view of lineage.views) {
    for (const moment of view.moments) {
      const { place } = moment;
      if (place === null || stepOf(moment.ma, stepMa) !== step) continue;
      for (const to of moment.to) {
        const key = [...place, ...to.place].join(',');
        const title = `${moment.title} (${plainText(view.name)})`;
        const before = ways.get(key);
        ways.set(
          key,
          before === undefined
            ? { from: place, to: to.place, land: to.land, title, views: [plainText(view.name)] }
            : {
                ...before,
                title: `${before.title}; ${title}`,
                views: before.views.includes(plainText(view.name))
                  ? before.views
                  : [...before.views, plainText(view.name)],
              },
        );
      }
    }
  }
  return [...ways.values()];
}

const RADIANS = Math.PI / 180;

function vector([latitude, longitude]: readonly [number, number]): [number, number, number] {
  const [phi, lambda] = [latitude * RADIANS, longitude * RADIANS];
  return [Math.cos(phi) * Math.cos(lambda), Math.cos(phi) * Math.sin(lambda), Math.sin(phi)];
}

/**
 * `count` places evenly along the shortest way over the globe from one place to another,
 * neither end among them.
 */
export function along(
  from: readonly [number, number],
  to: readonly [number, number],
  count: number,
): { latitude: number; longitude: number }[] {
  const [a, b] = [vector(from), vector(to)];
  const angle = Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  const sine = Math.sin(angle);
  if (sine < 1e-9) return [];
  return Array.from({ length: count }, (_, at) => {
    const share = (at + 1) / (count + 1);
    const [p, q] = [Math.sin((1 - share) * angle) / sine, Math.sin(share * angle) / sine];
    const [x, y, z] = [p * a[0] + q * b[0], p * a[1] + q * b[1], p * a[2] + q * b[2]];
    return {
      latitude: Math.asin(Math.min(1, Math.max(-1, z))) / RADIANS,
      longitude: Math.atan2(y, x) / RADIANS,
    };
  });
}
