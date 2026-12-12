/**
 * "Show what this method dated" (#1485): one dating method's records alone, on the layers that
 * can (the volcanoes, Humans, Caves, Impacts, Fossils). The method is the view's `dated`, so a link keeps it; each
 * such layer shows only what it dated, says so, and offers to show everything again.
 */

import { METHODS, type MethodId } from '../sources/datingMethods';
import type { FeatureCore } from './feature';

/** Show only what `method` dated, or, with null, everything again. */
export function showOnly(context: Pick<FeatureCore, 'change'>) {
  return (method: MethodId | null): void => {
    context.change((now) => ({ ...now, dated: method }));
  };
}

/** "dated by uranium–thorium", as a layer says what it shows. */
export function datedByText(method: MethodId): string {
  return `dated by ${METHODS[method].name}`;
}
