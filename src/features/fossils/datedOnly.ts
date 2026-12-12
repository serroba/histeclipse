/**
 * Fossils with one dating method picked (#1485). Every find is dated by the rock it lay in
 * ("fossils in their layers"), so that method shows them all and any other shows none; either
 * way a line says so, with a way back to every fossil. Pure.
 */

import { METHODS, type MethodId } from '../../sources/datingMethods';
import type { DeepNotePart } from '../../ui/deepChips';

/** How every fossil here is dated. */
const FOSSIL_METHOD: MethodId = 'biostratigraphy';

export function onlyDatedFossils(
  method: MethodId | null,
  show: (method: MethodId | null) => void,
): { readonly hidden: boolean; readonly note: readonly DeepNotePart[] } {
  if (method === null) return { hidden: false, note: [] };
  const hidden = method !== FOSSIL_METHOD;
  const by = METHODS[FOSSIL_METHOD].name.toLowerCase();
  return {
    hidden,
    note: [
      hidden
        ? ` None of the fossils is dated by ${METHODS[method].name}: each is dated by the rock it lay in (${by}). `
        : ` Every fossil is dated by the rock it lay in (${by}). `,
      {
        text: 'Show every fossil',
        run: () => {
          show(null);
        },
      },
    ],
  };
}
