/**
 * The paths, in the panel (#2390). The bar's picker picks the path the years follow, and beside
 * the globe it is always in view: the panel has no second one there, only the way to compare two
 * paths. On a phone the bar's picker is folded away while a panel is open, so the sheet keeps
 * one, in the bar's words (compare.css).
 */
import { SCENARIO_LABELS, SCENARIOS, type ScenarioId } from '../../data/warmingTypes';
import type { Change, ClimateShown } from './shown';
import { element } from '../../ui/dom';

const COMPARE = 'Compare two paths';

/** A path's name as the bar says it; its short name where two share the line, under a heading. */
function named(id: ScenarioId, short: boolean): string {
  return short ? SCENARIO_LABELS[id] : `${SCENARIO_LABELS[id]} path`;
}

function picker(name: string, choose: (id: ScenarioId) => void) {
  const root = element('select', { 'aria-label': name });
  root.addEventListener('change', () => {
    const next = SCENARIOS.find((id) => id === root.value);
    if (next) choose(next);
  });
  return {
    root,
    update(value: ScenarioId, other: ScenarioId | null) {
      const short = other !== null;
      if (!root.options.length || root.classList.contains('paired') !== short) {
        root.classList.toggle('paired', short);
        root.replaceChildren(
          ...SCENARIOS.map((id) =>
            // The scenario's code, for those who know the paths by it.
            element(
              'option',
              { value: id, title: `${SCENARIO_LABELS[id]} emissions · ${id}` },
              named(id, short),
            ),
          ),
        );
      }
      for (const option of root.options) option.disabled = option.value === other;
      root.value = value;
    },
  };
}

export function choices(change: Change): {
  root: HTMLElement;
  update(selection: Pick<ClimateShown, 'scenario' | 'compare'>): void;
} {
  const primary = picker('Emissions path', (scenario) => {
    change({ scenario });
  });
  const secondary = picker('Compare with', (compare) => {
    change({ compare });
  });
  const toggle = element('button', { type: 'button' }, COMPARE);
  // Where the bar picks the path, it is only named here, beside the one it is compared with.
  const name = element('strong', { class: 'path-name' });
  const left = element(
    'div',
    { class: 'path-first' },
    element('span', {}, 'On globe'),
    primary.root,
    name,
  );
  const right = element(
    'div',
    { class: 'path-second' },
    element('span', {}, 'Compare with'),
    secondary.root,
  );
  const root = element('div', { class: 'scenario-choices' }, toggle, left, right);
  toggle.addEventListener('click', () => {
    const alternative = primary.root.value === 'SSP5-8.5' ? 'SSP1-2.6' : 'SSP5-8.5';
    change({ compare: right.hidden === true ? alternative : null });
  });
  return {
    root,
    update({ scenario, compare }) {
      right.hidden = compare === null;
      root.classList.toggle('is-pair', !right.hidden);
      toggle.textContent = right.hidden ? COMPARE : 'Done';
      name.textContent = SCENARIO_LABELS[scenario];
      primary.update(scenario, compare);
      if (compare) secondary.update(compare, scenario);
    },
  };
}
