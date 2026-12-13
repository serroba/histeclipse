/**
 * A story's own tempo (#1648): evolution comes in bursts, with long quiet stretches between
 * them (punctuated equilibrium), so a story plays at its own rate of change rather than at one
 * even speed. Each step is given play time by how much changed in it (`changes`): how far its
 * number of kinds rose or fell, how many of its families first or last appear (as Sepkoski
 * counted them), and the parts of the world first found in. Genera alone will not do: most are
 * found in one step only, so nearly every step turns over nearly all its kinds. A floor keeps
 * the quietest steps passing, quickly, and the whole takes as long as it did at one speed.
 *
 * It reads finds, so a well-sampled stretch (a Lagerstätte) can look busier than it was; the
 * ratios are damped where kinds are few, and the even speed stays one tap away.
 *
 * The speed is eased between steps, so play speeds up and slows down rather than lurching.
 * Quiet stretches, two steps or more, are named so the chart and the moment can say that time
 * is passing quickly there, and how much of it.
 *
 * Pure.
 */

import { elementAt } from '../../util/arrays';
import type { Story, StoryStep } from './story';

/** The share of the busiest step's play time the quietest step gets. */
export const FLOOR = 0.15;
/** How sharply bursts stand out from the stretches between: change is raised to this power. */
const CONTRAST = 2;
/** A step below this share of the busiest step's time is quiet. */
const QUIET = 0.3;

/** A stretch play passes through quickly. */
export interface QuietStretch {
  /** Its oldest and youngest steps, Ma. */
  readonly from: number;
  readonly to: number;
  /** In words: `20 Myr pass quickly: less changed than at its busiest`, or `No finds for 10 Myr`. */
  readonly text: string;
}

export interface StoryTempo {
  /** Each step's weight, 0 to 1, oldest first: its share of the busiest step's play time. */
  readonly weights: readonly number[];
  /** How fast play goes at a moment, millions of years a second. */
  readonly speedAt: (ma: number) => number;
  readonly quiet: readonly QuietStretch[];
}

/** How the parts of change weigh against each other, each first scaled to its story's most. */
const PARTS = { diversity: 0.4, lineages: 0.4, regions: 0.2 } as const;
/** Kinds added to both sides of a ratio of diversity, so a few kinds more or less is not a burst. */
const DAMP = 10;

/**
 * The lineage a kind is counted in: its family, within the story's lineage; inside a family or
 * below, the story's own branch it is on.
 */
function lineageOf(story: Story, index: number): number {
  let branch = index;
  for (let at = index; at >= 0 && at !== story.clade.index;) {
    const node = elementAt(story.data.nodes, at);
    if (node.rank === 'family') return at;
    branch = at;
    at = node.parent;
  }
  return branch;
}

/** Each lineage within the story: the steps of its first and last finds. */
function lineageSpans(story: Story): { first: number; last: number }[] {
  const spans = new Map<number, { first: number; last: number }>();
  for (const kind of story.members) {
    const at = lineageOf(story, kind.node.index);
    const span = spans.get(at);
    spans.set(at, {
      first: Math.max(span?.first ?? kind.first, kind.first),
      last: Math.min(span?.last ?? kind.last, kind.last),
    });
  }
  return [...spans.values()];
}

/** Each value over the most of them; all 0 when none is above 0. */
function scaled(values: readonly number[]): number[] {
  const most = Math.max(Number.MIN_VALUE, ...values);
  return values.map((value) => value / most);
}

/**
 * How much changed in each step, 0 to 1: how far the number of kinds rose or fell (as a
 * ratio, damped where they are few), how many of its lineages first or last appear, and the
 * parts of the world it is first found in.
 */
export function changes(story: Story): number[] {
  const { steps } = story;
  const spans = lineageSpans(story);
  const found = new Set<number>();
  const diversity: number[] = [];
  const lineages: number[] = [];
  const regions: number[] = [];
  let before = 0;
  for (const step of steps) {
    diversity.push(Math.abs(Math.log((step.kinds + DAMP) / (before + DAMP))));
    lineages.push(
      spans.filter((span) => span.first === step.ma || (span.last === step.ma && step.ma > 0))
        .length,
    );
    let fresh = 0;
    step.byRegion.forEach((finds, region) => {
      if (finds > 0 && !found.has(region)) {
        found.add(region);
        fresh += 1;
      }
    });
    regions.push(fresh);
    before = step.kinds;
  }
  const [l, r] = [scaled(lineages), scaled(regions)];
  return scaled(diversity).map(
    (d, at) =>
      PARTS.diversity * d + PARTS.lineages * elementAt(l, at) + PARTS.regions * elementAt(r, at),
  );
}

/** Each step's weight: its change beside the most, sharpened, over the floor. */
export function weightsOf(story: Story): number[] {
  const change = changes(story);
  const most = Math.max(Number.MIN_VALUE, ...change);
  return change.map((each) => FLOOR + (1 - FLOOR) * (each / most) ** CONTRAST);
}

function stretchText(steps: readonly StoryStep[], myr: number): string {
  const said = myr.toLocaleString('en');
  return elementAt(steps, 0).finds === 0
    ? `No finds for ${said} Myr`
    : `${said} Myr pass quickly: less changed than at its busiest`;
}

/** The runs of two quiet steps or more, gaps in the record apart. */
function quietOf(story: Story, weights: readonly number[]): QuietStretch[] {
  const out: QuietStretch[] = [];
  let start = -1;
  const close = (end: number): void => {
    if (start >= 0 && end - start >= 2) {
      const run = story.steps.slice(start, end);
      const from = elementAt(run, 0).ma;
      const to = elementAt(run, run.length - 1).ma;
      out.push({ from, to, text: stretchText(run, from - to + story.data.stepMa) });
    }
    start = -1;
  };
  // A gap in the record is a stretch of its own, apart from a quiet one with finds.
  const empty = (at: number): boolean => elementAt(story.steps, at).finds === 0;
  weights.forEach((weight, at) => {
    if (start >= 0 && (weight >= QUIET || empty(at) !== empty(start))) close(at);
    if (weight < QUIET && start < 0) start = at;
  });
  close(weights.length);
  return out;
}

/**
 * The story's tempo, taking as long as playing it at `evenSpeed` Ma a second would: each step
 * a share of that time by its weight, the speed between steps eased from one to the next.
 */
export function storyTempo(story: Story, evenSpeed: number): StoryTempo {
  const { steps } = story;
  const weights = weightsOf(story);
  const stepMa = story.data.stepMa;
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const oldest = elementAt(steps, 0).ma;
  const youngest = elementAt(steps, steps.length - 1).ma;
  const seconds = Math.max(stepMa, oldest - youngest) / evenSpeed;
  // Each step plays its own stretch of time (a step's width; the ends half that, as play
  // starts and stops on them) in its share of the seconds.
  const speeds = weights.map((weight, at) => {
    const ends = (at === 0 ? 0.5 : 0) + (at === steps.length - 1 ? 0.5 : 0);
    const width = steps.length === 1 ? stepMa : stepMa * (1 - ends);
    return width / ((seconds * weight) / total);
  });
  return {
    weights,
    speedAt: (ma) => {
      if (steps.length < 2) return evenSpeed;
      // Where between steps' centres the moment lies, eased in the logarithm of the speed.
      const place = Math.min(steps.length - 1, Math.max(0, (oldest - ma) / stepMa));
      const at = Math.min(steps.length - 2, Math.floor(place));
      const t = place - at;
      const before = Math.log(elementAt(speeds, at));
      const after = Math.log(elementAt(speeds, at + 1));
      return Math.exp(before + (after - before) * t);
    },
    quiet: quietOf(story, weights),
  };
}

/** The quiet stretch a moment falls in, if any. */
export function quietAt(tempo: StoryTempo, ma: number): QuietStretch | null {
  return tempo.quiet.find((stretch) => ma <= stretch.from && ma >= stretch.to) ?? null;
}
