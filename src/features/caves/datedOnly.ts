/**
 * Caves with one dating method picked (#1485): only the caves whose speleothems growing at the
 * moment that method dated, a line saying so, how many caves it dated in all, and a way back to
 * every cave. Pure.
 */

import type { CaveMark, Caves } from '../../data/caves';
import type { MethodId } from '../../sources/datingMethods';
import type { DeepNotePart } from '../../ui/deepChips';
import { datedByText } from '../datedOnly';
import { methodsOf } from './card';

export function onlyDatedCaves(
  caves: Caves,
  marks: readonly CaveMark[],
  method: MethodId | null,
  show: (method: MethodId | null) => void,
): { readonly marks: readonly CaveMark[]; readonly note: readonly DeepNotePart[] } {
  if (method === null) return { marks, note: [] };
  const dated = marks.flatMap((mark) => {
    const growing = mark.growing.filter((each) => methodsOf(each).includes(method));
    return growing.length === 0 ? [] : [{ ...mark, growing }];
  });
  const all = caves.caves.filter((cave) =>
    cave.speleothems.some((each) => methodsOf(each).includes(method)),
  ).length;
  return {
    marks: dated,
    note: [
      ` Only the caves ${datedByText(method)}: ${all === 1 ? 'one' : String(all)} in all. `,
      {
        text: 'Show every cave',
        run: () => {
          show(null);
        },
      },
    ],
  };
}
