import { citedText } from '../../ui/citedText';
import { coastFrequency } from './coastFrequency';
import { coordinates } from './coordinates';
import type { ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { seaReading, type PlaceView } from './readings';
import { seaLevelAt } from './seaLevel';
import { pathName } from './pathName';

type Coast = Pick<PlaceView, 'point' | 'year' | 'scenario'> & {
  fields: Pick<PlaceView['fields'], 'sea' | 'seaFailed'>;
};

function nearby(view: Coast, scenario: ScenarioId) {
  const { sea, seaFailed } = view.fields;
  if (!sea) return seaFailed ? 'Sea-level data unavailable.' : 'Loading sea level…';
  const result = seaLevelAt(sea, scenario, view.year, view.point);
  if (!result.regional)
    return {
      scenario: 'No nearby map for this pathway.',
      year: 'Nearby maps cover 2050 and 2100.',
      inland: 'No sea-level grid point within 125 km.',
      unavailable: 'Nearby map unavailable.',
      clipped: 'Outside the map range.',
    }[result.reason];
  const { value, note } = seaReading(result.regional);
  const { cell, distanceKm } = result.regional;
  return element(
    'span',
    {},
    value + ' (' + note + ')',
    element('br'),
    element(
      'span',
      { class: 'climate-fine' },
      coordinates(cell.latitude, cell.longitude) +
        ' · ' +
        String(Math.round(distanceKm)) +
        ' km away',
    ),
  );
}

export function stormFlood(jump: (year: number) => void): {
  root: HTMLDetailsElement;
  update: (view: Coast, second: ScenarioId | null) => void;
} {
  const worldwide = coastFrequency();
  const readings = element('dl');
  const heading = element('strong');
  const buttons = [2050, 2100].map((year) => {
    const button = element('button', { type: 'button' }, 'View ' + String(year));
    button.addEventListener('click', () => {
      jump(year);
    });
    return { button, year };
  });
  const root = element(
    'details',
    { class: 'storm-flood' },
    element('summary', {}, 'Storm surge, rain and sea level'),
    element(
      'p',
      {},
      'Wind pushes seawater ashore. Rising seas give the surge a higher starting point. If heavy rain swells rivers while high coastal water slows drainage, flooding can worsen. ',
      element(
        'a',
        {
          href: 'https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-11/',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'AR6 · §11.8.2',
      ),
    ),
    heading,
    readings,
    element('div', { class: 'climate-row' }, ...buttons.map((b) => b.button)),
    element(
      'p',
      { class: 'climate-fine' },
      'Median sea-level change and likely range in cm from 1995–2014 at the nearest covered 1° grid point within 125 km. The distance is to the sample. An inland pin can have a nearby sample without coastal exposure. Map rounding adds about 2 cm of uncertainty. Surge height and flood depth at the pin are unavailable. Tides, terrain and defences matter. ',
      ...citedText('[IPCC AR6 · Chapter 9](foxKemper2021) · [Sea level data](garner2021)'),
    ),
    worldwide.root,
  );
  return {
    root,
    update(view, second) {
      heading.textContent = 'Nearby sea level · ' + String(view.year);
      const scenarios = second ? [view.scenario, second] : [view.scenario];
      worldwide.update(view.year, scenarios);
      readings.replaceChildren(
        ...scenarios.flatMap((id) => [
          element('dt', {}, ...pathName(id)),
          element('dd', {}, nearby(view, id)),
        ]),
      );
      for (const { button, year } of buttons)
        button.setAttribute('aria-pressed', String(view.year === year));
    },
  };
}
