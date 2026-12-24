/**
 * Which map of the change since 1850–1900 the globe shows for a year on the bar (#2181), and what
 * the page says of it. Up to today, Berkeley Earth's five-year mean the year falls in. Past
 * today, the IPCC's map for the highest level of global warming the path picked has reached by
 * then: those maps are by level, not by year, so each holds until the path reaches the next. Until
 * it reaches the first, the last measured map holds.
 */

import type { MeasuredWarming, WarmingFrame } from '../../data/measuredWarming';
import { milestones, type Milestone } from '../../data/warmingMilestones';
import type { WarmingLevels } from '../../data/warmingLevels';
import { SCENARIO_LABELS, type ScenarioId, type WarmingLevel } from '../../data/warmingTypes';
import { isAhead, PRESENT_YEAR } from '../../time/present';

interface Path {
  readonly scenario: ScenarioId;
  /** The next level it reaches; null where it reaches no other by 2100. */
  readonly next: Milestone | null;
}

export type YearsWarming =
  | {
      readonly kind: 'measured';
      readonly frame: WarmingFrame;
      /** The first year its mean takes in, of those ending at the frame's. */
      readonly from: number;
      /** Past today, the path on the bar, which has reached none of the levels yet. */
      readonly path: Path | null;
    }
  | {
      readonly kind: 'projected';
      readonly level: WarmingLevel;
      /** The 20 years whose mean is the first above the level. */
      readonly reached: readonly [number, number];
      readonly path: Path;
    };

/** The five-year mean a year falls in; past the last, the last. */
export function frameOf(measured: MeasuredWarming, year: number): WarmingFrame {
  const frames = [...measured.frames].sort((a, b) => a.year - b.year);
  const frame = frames.find((each) => each.year >= year) ?? frames.at(-1);
  if (frame === undefined) throw new Error('No measured-warming frames');
  return frame;
}

function measuredMap(measured: MeasuredWarming, year: number, path: Path | null): YearsWarming {
  const frame = frameOf(measured, year);
  return { kind: 'measured', frame, from: frame.year - measured.years + 1, path };
}

/** The map for `year` along `scenario`; past today it needs the levels, and is null without. */
export function yearsWarming(
  data: { readonly measured: MeasuredWarming | null; readonly levels: WarmingLevels | null },
  year: number,
  scenario: ScenarioId,
  present = PRESENT_YEAR,
): YearsWarming | null {
  const { measured, levels } = data;
  if (!isAhead(year, present)) return measured && measuredMap(measured, year, null);
  if (levels === null) return null;
  const all = milestones(levels, scenario);
  const latest = all.findLast((item) => item.year !== null && item.year <= year);
  const next = all.find((item) => item.year !== null && item.year > year) ?? null;
  if (latest === undefined || latest.central === null)
    return measured && measuredMap(measured, year, { scenario, next });
  return {
    kind: 'projected',
    level: latest.level,
    reached: latest.central,
    path: { scenario, next },
  };
}

const levelText = (level: WarmingLevel): string => `${String(level)} °C`;
const pathText = ({ scenario }: Path): string => `${SCENARIO_LABELS[scenario]} path`;
const nextText = ({ next }: Path): string =>
  next === null
    ? 'It reaches no higher level mapped by 2100.'
    : `It reaches ${levelText(next.level)} about ${String(next.year)}.`;

/**
 * The line beside the key: which map this is, and past today why this one, which a narrow screen
 * leaves to the layer's own note.
 */
export function warmingKeyText(shown: YearsWarming): {
  readonly which: string;
  readonly why: string;
} {
  if (shown.kind === 'projected') {
    return {
      which: `Globe: projected at ${levelText(shown.level)} of global warming`,
      why: `, the highest level the ${pathText(shown.path)} has reached`,
    };
  }
  const mean = `${String(shown.from)}–${String(shown.frame.year)} mean`;
  if (shown.path === null) return { which: `Globe: measured, ${mean}`, why: '' };
  const { next } = shown.path;
  return {
    which: `Globe: still measured, ${mean}`,
    why:
      next === null
        ? `, as the ${pathText(shown.path)} reaches none of the levels mapped by 2100`
        : `, until the ${pathText(shown.path)} reaches ${levelText(next.level)} about ${String(next.year)}`,
  };
}

/** What the Layers panel says under the layer: the same in full. */
export function warmingSaid(shown: YearsWarming): string {
  if (shown.kind === 'projected') {
    return `The globe shows the change projected at ${levelText(shown.level)} of global warming, against 1850–1900: not a year’s weather. The ${pathText(shown.path)} first averages above that level over ${shown.reached.join('–')} (central estimate). These maps are by warming level, so this one holds until the next. ${nextText(shown.path)} Hatched: natural variation can mask the change, or the models disagree.`;
  }
  const measured = `The globe shows the change measured over ${String(shown.from)}–${String(shown.frame.year)}, against 1850–1900. Grey: no measurements.`;
  if (shown.path === null) return measured;
  return `${measured} It holds until the ${pathText(shown.path)} reaches the first level with a projected map. ${nextText(shown.path)}`;
}
