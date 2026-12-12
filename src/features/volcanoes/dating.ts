/**
 * How a volcano's eruptions near the year were dated (#1485): each eruption's GVP evidence read as
 * methods, with the GVP's own words for each; and, with one method picked, only the eruptions it
 * dated. Pure.
 */

import { volcanoesText, type Volcanoes, type VolcanoMark } from '../../data/volcanoes';
import { methodsOfVolcanoEvidence, type MethodId } from '../../sources/datingMethods';
import type { Dating } from '../../ui/datingSteps';
import { datedByText } from '../datedOnly';

/** Whether `method` dated an eruption, by its GVP evidence. */
const datedBy = (evidence: string | null, method: MethodId): boolean =>
  evidence !== null && methodsOfVolcanoEvidence(evidence).includes(method);

/**
 * The volcanoes near the year with only the eruptions `method` dated (#1485), each mark's VEI and
 * certainty from those alone; with no method, all of them.
 */
export function onlyDated(
  marks: readonly VolcanoMark[],
  method: MethodId | null,
): readonly VolcanoMark[] {
  if (method === null) return marks;
  return marks.flatMap((mark) => {
    const eruptions = mark.eruptions.filter((eruption) => datedBy(eruption.evidence, method));
    if (eruptions.length === 0) return [];
    const known = eruptions.flatMap((eruption) => (eruption.vei === null ? [] : [eruption.vei]));
    return [
      {
        ...mark,
        eruptions,
        vei: known.length === 0 ? null : Math.max(...known),
        uncertain: eruptions.every((eruption) => !eruption.confirmed),
      },
    ];
  });
}

/** How many eruptions in the whole record `method` dated, at any time. */
export function datedInAll(data: Volcanoes, method: MethodId): number {
  return data.eruptions.filter(([, , , , , , , evidence]) =>
    datedBy(data.evidence[evidence] ?? null, method),
  ).length;
}

/** What the layer says of the eruptions it marks, and, with a method, that it marks only its. */
export function volcanoesSaid(
  data: Volcanoes,
  marks: readonly VolcanoMark[],
  year: number,
  method: MethodId | null,
): string {
  const text = volcanoesText(marks, year);
  if (method === null) return text;
  const all = datedInAll(data, method);
  return `${text} Only eruptions ${datedByText(method)}: ${all.toLocaleString('en')} in the whole record.`;
}

export function volcanoDating(mark: VolcanoMark): Omit<Dating, 'calibrate'> {
  const { eruptions } = mark;
  return {
    each: eruptions.map((eruption) => methodsOfVolcanoEvidence(eruption.evidence)),
    of: (count, all) =>
      all === 1
        ? 'This eruption'
        : count === all
          ? `All ${String(all)} of these eruptions`
          : `${String(count)} of these ${String(all)} eruptions`,
    said: (method: MethodId) => {
      const words = new Set(
        eruptions.flatMap((eruption) =>
          eruption.evidence !== null && datedBy(eruption.evidence, method)
            ? [eruption.evidence]
            : [],
        ),
      );
      return words.size === 0
        ? undefined
        : `${[...words].join('; ')} (Smithsonian Global Volcanism Program)`;
    },
  };
}
