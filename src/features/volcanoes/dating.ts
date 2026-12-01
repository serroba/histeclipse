/**
 * How a volcano's eruptions near the year were dated (#1485): each eruption's GVP evidence read as
 * methods, with the GVP's own words for each. Pure.
 */

import type { VolcanoMark } from '../../data/volcanoes';
import { methodsOfVolcanoEvidence, type MethodId } from '../../sources/datingMethods';
import type { Dating } from '../../ui/datingSteps';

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
          eruption.evidence !== null && methodsOfVolcanoEvidence(eruption.evidence).includes(method)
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
