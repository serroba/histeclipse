/**
 * A path where it heads a column or labels a figure (#2418): its name in everyday words, as the
 * years' bar and the picker say it (#2390), and its code small with it, for those who know the
 * paths by their codes. One way for every table, so "Very high" and SSP5-8.5 are seen to be one.
 */

import { SCENARIO_LABELS, type ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import './pathName.css';

/** The name, then the code: under the name in a head or a label, beside it in a sentence. */
export function pathName(id: ScenarioId): [string, HTMLElement] {
  // The space is for a reader who hears or copies the words: the code is its own word.
  return [`${SCENARIO_LABELS[id]} `, element('span', { class: 'path-code' }, id)];
}

/** A table's head: the columns before the paths in plain words, then one for each path. */
export function pathHeads(before: readonly string[], paths: readonly ScenarioId[]): HTMLElement[] {
  return [...before.map((words) => [words]), ...paths.map(pathName)].map((label) =>
    element('th', { scope: 'col' }, ...label),
  );
}
