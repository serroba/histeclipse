/**
 * Where a path picked has no estimate (#2393): the row says so first, in the names the years' bar
 * uses, and offers each path that has one. No figure is borrowed from another path.
 */

import { SCENARIO_LABELS, type ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import './otherPaths.css';

/** Put the path `to` in place of `from`, a path picked that has no estimate. */
export type Replace = (from: ScenarioId, to: ScenarioId) => void;

/** Paths by name, as the bar says them: "the Low path", "the Low, High and Very high paths". */
export function pathNames(ids: readonly ScenarioId[]): string {
  const names = ids.map((id) => SCENARIO_LABELS[id]);
  const last = names.pop() ?? '';
  const list = names.length > 0 ? `${names.join(', ')} and ${last}` : last;
  return `the ${list} ${ids.length === 1 ? 'path' : 'paths'}`;
}

export function otherPaths(
  covered: readonly ScenarioId[],
  replace: Replace,
): {
  readonly root: HTMLElement;
  /** Told the paths picked, it gives back those of them that have an estimate, to be shown. */
  update(picked: readonly ScenarioId[]): ScenarioId[];
} {
  const says = element('p');
  let from: ScenarioId | undefined;
  const offers = covered.map((id) => {
    const offer = element(
      'button',
      { type: 'button', class: 'climate-pick' },
      `${SCENARIO_LABELS[id]} path`,
    );
    offer.addEventListener('click', () => {
      if (from !== undefined) replace(from, id);
    });
    return offer;
  });
  const root = element(
    'div',
    { class: 'other-paths', hidden: '' },
    says,
    element('div', { class: 'climate-row' }, ...offers),
  );
  return {
    root,
    update(picked) {
      const gaps = picked.filter((id) => !covered.includes(id));
      from = gaps[0];
      root.hidden = gaps.length === 0;
      says.textContent = gaps.length === 0 ? '' : `No estimate on ${pathNames(gaps)}. See it on:`;
      // A path already beside the one without an estimate is in the table: no need to offer it.
      offers.forEach((offer, at) => {
        offer.hidden = picked.some((id) => id === covered[at]);
      });
      return picked.filter((id) => covered.includes(id));
    },
  };
}
