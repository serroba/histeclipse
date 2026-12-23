import type { ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import type { PlaceView } from './readings';

function note(title: string, text: string) {
  return element('p', {}, element('b', {}, title + ' · '), text);
}

type Selection = Pick<PlaceView, 'year' | 'scenario'>;

export function impactGuide(): {
  root: HTMLDetailsElement;
  update(view: Selection, second: ScenarioId | null): void;
} {
  const period = element('p');
  const exposure = element('p');
  const food = element('p');
  const root = element(
    'details',
    { class: 'period-comparison plan-metric impact-guide' },
    element('summary', {}, 'What the impact estimates assume'),
    period,
    exposure,
    food,
    note(
      'Heat',
      'The 1° estimate counts residents on each hot day. Compare 2020 residents with projected residents under the same heat. Illness also depends on age, work, housing and cooling.',
    ),
    note(
      'Malaria and dengue',
      'Regional examples compare 2070–2099 with 1970–1999 across scenarios. They describe suitable weather. Prevention and care affect actual cases.',
    ),
    note(
      'Crops',
      'Each 0.5° cell assumes the crop grows there under 2015 management. Full irrigation assumes enough water. Farmers could change varieties or planting dates.',
    ),
    note(
      'Biodiversity',
      'Local warming and rainfall use the highest global warming level reached so far. Regional habitat examples and worldwide extinction risk have different scales.',
    ),
    note(
      'Marine fisheries',
      'The 1° estimate includes discarded catch. Future effort stays at 2015 levels. Fleets and quotas could change.',
    ),
  );
  return {
    root,
    update({ year, scenario }: Selection, second: ScenarioId | null) {
      const start = Math.floor(year / 20) * 20;
      const covered = year >= 2020 && year < 2100;
      period.textContent = covered
        ? String(start) +
          '–' +
          String(start + 19) +
          ' · Heat, crops and catch share a 1995–2014 reference. The selected paths below have matching simulations. Coverage still depends on the pin.'
        : 'Heat, crops and catch cover 2020–2099. Choose a year in that range.';
      const paths = second ? [scenario, second] : [scenario];
      const pair = paths.filter((id) => id === 'SSP1-2.6' || id === 'SSP5-8.5');
      const people = paths.filter((id) => id === 'SSP3-7.0' || pair.some((p) => p === id));
      exposure.hidden = food.hidden = !covered;
      exposure.textContent =
        'Heat with population · ' + (people.join(' and ') || 'Unavailable for this selection');
      food.textContent =
        'Crops and catch · ' + (pair.join(' and ') || 'Unavailable for this selection');
    },
  };
}
