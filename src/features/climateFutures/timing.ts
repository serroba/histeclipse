/** AR6 Table 4.5. A coloured strip spans the whole first 20-year window, never one year. */
import type { WarmingLevels } from '../../data/warmingLevels';
import type { WarmingLevel } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { scenariosAt, type ScenarioId } from './scenarios';
import { pathName } from './pathName';
import './timing.css';

type Path = ReturnType<typeof scenariosAt>[number];

interface Timing {
  readonly root: HTMLElement;
  readonly update: (index: WarmingLevels, level: WarmingLevel, scenario: ScenarioId) => void;
}

// Shared across all four levels, including the windows that start before 2020.
const FIRST = 2010;
const LAST = 2100;

function axis(): HTMLElement {
  return element(
    'div',
    { class: 'timing-axis', 'aria-hidden': 'true' },
    element('span', {}, 'Emissions'),
    element(
      'span',
      { class: 'timing-years' },
      element('span', {}, String(FIRST)),
      element('span', {}, String(LAST)),
    ),
    element('span', {}, 'Central estimate'),
  );
}

function pathButton(path: Path, select: (id: ScenarioId) => void) {
  const { id, label } = path;
  const band = element('span', { class: 'timing-band' });
  const period = element('span', { class: 'timing-period' });
  const button = element(
    'button',
    { class: 'timing-path', type: 'button', 'aria-label': `${label} emissions` },
    element('span', {}, label),
    element('span', { class: 'timing-track', 'aria-hidden': 'true' }, band),
    period,
  );
  button.addEventListener('click', () => {
    select(id);
  });
  return {
    button,
    update({ central }: Path, selected: boolean) {
      button.setAttribute('aria-pressed', String(selected));
      band.hidden = central === null;
      if (central === null) {
        period.textContent = 'Not by 2100';
      } else {
        const [start, end] = central;
        period.textContent = `${String(start)}–${String(end)}`;
        const year = 100 / (LAST - FIRST + 1);
        band.style.left = `${String((start - FIRST) * year)}%`;
        band.style.width = `${String((end - start + 1) * year)}%`;
      }
      button.setAttribute('aria-description', `Central estimate for ${id}, ${period.textContent}.`);
    },
  };
}

/** Keep the same buttons across changes of level so the keyboard focus stays on the path. */
export function timing(select: (id: ScenarioId) => void): Timing {
  const title = element('p', { class: 'timing-title' });
  const list = element('div', { role: 'group', 'aria-label': 'Emissions paths' }, axis());
  const name = element('strong');
  const emissions = element('span');
  const range = element('p');
  const detail = element(
    'div',
    { class: 'timing-detail', role: 'status', 'aria-atomic': 'true' },
    element('p', {}, name, ' · ', emissions),
    range,
  );
  const root = element(
    'div',
    { class: 'climate-timing' },
    title,
    list,
    detail,
    element(
      'p',
      { class: 'timing-note' },
      'A single hot year can exceed this level sooner. The IPCC assigns no probabilities to these paths. ',
      element(
        'a',
        {
          href: 'https://www.ipcc.ch/report/ar6/wg1/downloads/report/IPCC_AR6_WGI_Chapter04.pdf#page=30',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'Table 4.5',
      ),
    ),
  );
  const rows = new Map<ScenarioId, ReturnType<typeof pathButton>>();
  let previous: { index: WarmingLevels; level: WarmingLevel; scenario: ScenarioId } | undefined;
  return {
    root,
    update(index: WarmingLevels, level: WarmingLevel, scenario: ScenarioId) {
      // Moving the globe changes local readings, while this comparison stays global.
      if (previous?.index === index && previous.level === level && previous.scenario === scenario)
        return;
      previous = { index, level, scenario };
      title.textContent = `First 20-year average above ${String(level)}°C`;
      for (const path of scenariosAt(index, level)) {
        let row = rows.get(path.id);
        if (row === undefined) {
          row = pathButton(path, select);
          rows.set(path.id, row);
          list.append(row.button);
        }
        row.update(path, path.id === scenario);
        if (path.id === scenario) {
          name.replaceChildren(...pathName(path.id));
          emissions.textContent = path.emissions;
          range.textContent = path.range;
        }
      }
    },
  };
}
