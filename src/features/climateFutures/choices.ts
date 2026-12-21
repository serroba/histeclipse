import type { WarmingLevels } from '../../data/warmingLevels';
import { SCENARIOS, type ScenarioId } from '../../data/warmingTypes';
import type { ClimateSelection } from '../../state/slices/climate';
import { element } from '../../ui/dom';
import { scenariosAt } from './scenarios';

type Change = (patch: Partial<ClimateSelection>) => void;

function picker(name: string, choose: (id: ScenarioId) => void) {
  const root = element('select', { 'aria-label': name });
  root.addEventListener('change', () => {
    const next = SCENARIOS.find((id) => id === root.value);
    if (next) choose(next);
  });
  return {
    root,
    update(index: WarmingLevels, value: ScenarioId, other: ScenarioId | null) {
      const compact = other !== null;
      if (!root.options.length || root.classList.contains('paired') !== compact) {
        root.classList.toggle('paired', compact);
        root.replaceChildren(
          ...scenariosAt(index, 2).map(({ id, label }) => {
            const title = label + ' emissions · ' + id;
            return element('option', { value: id, title }, compact ? label : title);
          }),
        );
      }
      for (const option of root.options) option.disabled = option.value === other;
      root.value = value;
    },
  };
}

export function choices(change: Change): {
  root: HTMLElement;
  update(index: WarmingLevels, selection: ClimateSelection): void;
} {
  const primary = picker('Emissions scenario', (scenario) => {
    change({ scenario });
  });
  const secondary = picker('Compare with', (compare) => {
    change({ compare });
  });
  const toggle = element('button', { type: 'button' }, 'Compare');
  const left = element('div', {}, element('span', {}, 'On globe'), primary.root);
  const right = element('div', {}, element('span', {}, 'Compare with'), secondary.root);
  const root = element('div', { class: 'scenario-choices' }, toggle, left, right);
  toggle.addEventListener('click', () => {
    const alternative = primary.root.value === 'SSP5-8.5' ? 'SSP1-2.6' : 'SSP5-8.5';
    change({ compare: right.hidden === true ? alternative : null });
  });
  return {
    root,
    update(index, { scenario, compare }) {
      right.hidden = compare === null;
      root.classList.toggle('is-pair', !right.hidden);
      toggle.textContent = right.hidden ? 'Compare' : 'Done';
      primary.update(index, scenario, compare);
      if (compare) secondary.update(index, compare, scenario);
    },
  };
}
