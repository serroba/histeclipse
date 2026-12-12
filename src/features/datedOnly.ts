/**
 * "Show what this method dated" (#1485): one dating method's records alone, on the layers that
 * can (the volcanoes, Humans, Caves, Impacts, Fossils, Ancient genomes). The method is the view's
 * `dated`, so a link keeps it; each such layer shows only what it dated, says so, and offers to
 * show everything again.
 */

import { METHODS, type MethodId } from '../sources/datingMethods';
import type { FeatureCore, LayerAction } from './feature';

/** Show only what `method` dated, or, with null, everything again. */
export function showOnly(context: Pick<FeatureCore, 'change'>) {
  return (method: MethodId | null): void => {
    context.change((now) => ({ ...now, dated: method }));
  };
}

/** The Layers panel's step back to everything ("Show every genome again"), while one method's show. */
export function everyAgain(
  label: string,
  method: MethodId | null,
  only: (method: MethodId | null) => void,
): LayerAction | null {
  return method === null
    ? null
    : {
        label,
        run: () => {
          only(null);
        },
      };
}

/** "dated by uranium–thorium", as a layer says what it shows. */
export function datedByText(method: MethodId): string {
  return `dated by ${METHODS[method].name}`;
}
