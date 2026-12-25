/**
 * The emissions paths picked on the years' bar, past today: the one the years follow (#2179), and
 * a second to compare with it where a strip draws the paths (#2180). Beside the speed, drawn as
 * the speed is.
 */

import { SCENARIO_LABELS, SCENARIOS, type ScenarioId } from '../data/warmingTypes';
import { element } from './dom';

export interface PathsView {
  /** The emissions path the years past today follow; null up to today. */
  readonly path: ScenarioId | null;
  /** The second path the strips draw beside it, if the reader compares two. */
  readonly compare: ScenarioId | null;
  /** Whether a strip is drawing the paths, so a second one would show. */
  readonly comparable: boolean;
}

export interface PathPickers {
  readonly path: HTMLSelectElement;
  readonly compare: HTMLSelectElement;
  render(view: PathsView): void;
}

export function createPathPickers(handlers: {
  onPath: (path: ScenarioId) => void;
  onCompare: (path: ScenarioId | null) => void;
}): PathPickers {
  const path = element(
    'select',
    {
      class: 'history-path',
      'aria-label': 'Emissions path for the years after today',
      'data-testid': 'history-path',
      hidden: '',
    },
    ...SCENARIOS.map((id) => element('option', { value: id }, `${SCENARIO_LABELS[id]} path`)),
  );
  path.addEventListener('change', () => {
    const picked = SCENARIOS.find((id) => id === path.value);
    if (picked !== undefined) handlers.onPath(picked);
  });
  // The first choice is none: named as what the list is for until a path is picked, then as
  // the way back.
  const none = element('option', { value: '' }, 'Compare with…');
  const second = SCENARIOS.map((id) =>
    element('option', { value: id }, `vs ${SCENARIO_LABELS[id]}`),
  );
  const compare = element(
    'select',
    {
      class: 'history-path history-compare',
      'aria-label': 'Second emissions path to compare',
      'data-testid': 'history-compare',
      hidden: '',
    },
    none,
    ...second,
  );
  compare.addEventListener('change', () => {
    handlers.onCompare(SCENARIOS.find((id) => id === compare.value) ?? null);
  });
  return {
    path,
    compare,
    render(view) {
      path.hidden = view.path === null;
      if (view.path !== null) path.value = view.path;
      compare.hidden = view.path === null || !view.comparable;
      compare.value = view.compare ?? '';
      none.textContent = view.compare === null ? 'Compare with…' : 'No comparison';
      // A path is never compared with itself.
      for (const option of second) option.hidden = option.disabled = option.value === view.path;
    },
  };
}
