/**
 * Craters with one dating method picked (#1485): only those whose paper dated them by it, a line
 * saying so, how many it dated in all, and a way back to every crater. A crater with no paper
 * here is "not stated", so picking that shows the rest. Pure.
 */

import type { ImpactMark, Impacts } from '../../data/impacts';
import type { MethodId } from '../../sources/datingMethods';
import type { DeepNotePart } from '../../ui/deepChips';
import { datedByText } from '../datedOnly';
import { craterDating } from './dating';

function datedBy(name: string, method: MethodId): boolean {
  return craterDating(name).each.some((methods) => methods.includes(method));
}

/** The line said when only one method's craters show: how many it dated in all. */
export function onlyCratersText(data: Impacts, method: MethodId): string {
  const all = data.impacts.filter((impact) => datedBy(impact.name, method)).length;
  return `Only the craters ${datedByText(method)}: ${all === 1 ? 'one' : String(all)} in all.`;
}

export function onlyDatedCraters(
  data: Impacts,
  marks: readonly ImpactMark[],
  method: MethodId | null,
  show: (method: MethodId | null) => void,
): { readonly marks: readonly ImpactMark[]; readonly note: readonly DeepNotePart[] } {
  if (method === null) return { marks, note: [] };
  return {
    marks: marks.filter((mark) => datedBy(mark.impact.name, method)),
    note: [
      ` ${onlyCratersText(data, method)} `,
      {
        text: 'Show every crater',
        run: () => {
          show(null);
        },
      },
    ],
  };
}
