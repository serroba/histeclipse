import { element } from '../../ui/dom';
import { insideWrapped } from '../../util/polygons';
import { report } from './oceanChanges';
import { once, type Area } from './regional';
import { mapReading, type PlaceView } from './readings';

// IPCC AR6 WGII 2.5.1.3 and Figures 2.6–2.7. Atlas regions locate broad examples only.
const examples: Partial<Record<string, string>> = {
  NSA: 'northern South America',
  NWS: 'northern South America',
  ESAF: 'southern Africa',
  WSAF: 'southern Africa',
  NAU: 'much of Australia',
  EAU: 'much of Australia',
  CAU: 'much of Australia',
  SAU: 'much of Australia',
  RAR: 'high northern latitudes',
  NWN: 'high northern latitudes',
  NEN: 'high northern latitudes',
};

function localContext(area: Area | undefined) {
  const example = area && examples[area.id];
  return element(
    'p',
    {},
    element('b', {}, area ? area.name + ' · ' : ''),
    example !== undefined
      ? 'The IPCC highlights ' +
          example +
          ' among the places where species face the greatest losses of suitable climate (medium confidence). This broad pattern varies within the region.'
      : 'No regional example here. A gap tells us nothing about local risk.',
  );
}

function path(view: PlaceView) {
  const { level, scenario } = view;
  const title = element('b', {}, scenario + ' · ');
  if (!level) return element('p', {}, title, 'Before the first 1.5°C milestone.');
  const heat = mapReading(view, 'temperature');
  const rain = mapReading(view, 'precipitation');
  const median = { 1.5: 9, 2: 10, 3: 12, 4: 13 }[level];
  return element(
    'div',
    {},
    element('p', {}, title, String(level) + '°C global warming'),
    element('p', {}, 'Here · Warming ' + heat.value + ' · Rainfall ' + rain.value),
    element(
      'p',
      {},
      'Worldwide · ' +
        String(median) +
        '% of assessed species at very high risk of extinction (median).',
    ),
  );
}

export function biodiversity(): {
  root: HTMLDetailsElement;
  update: (view: PlaceView, other: PlaceView | null) => void;
} {
  const region = element('div');
  const paths = element('div');
  const root = element(
    'details',
    { class: 'period-comparison plan-metric biodiversity' },
    element('summary', {}, 'Habitat and biodiversity risks'),
    region,
    element(
      'p',
      {},
      'Changes in heat and rainfall can shift where species find suitable habitat. On land, roads and farms can block movement. Protecting connected habitats can help.',
    ),
    paths,
    element(
      'p',
      { class: 'climate-fine' },
      'Each path uses its highest global milestone reached by the selected year. Local changes use the nearest 1° sample against 1850–1900. A dash means no reading.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'The worldwide figures describe risk across assessed terrestrial and freshwater species. They cannot predict losses at this pin or the year of an extinction. ',
      report('https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-2/', 'IPCC · Figures 2.6 and 2.7'),
    ),
  );
  let first: PlaceView | undefined;
  let second: PlaceView | null = null;
  const lookup = once<Area>(render);
  function render() {
    if (!first || !root.open) return;
    const { point, regions } = first;
    paths.replaceChildren(path(first));
    if (second) paths.append(path(second));
    const areas = regions ? lookup(regions) : null;
    if (!areas) {
      region.textContent = areas === null ? 'Regional evidence unavailable.' : 'Finding region…';
      return;
    }
    region.replaceChildren(
      localContext(areas.find((a) => insideWrapped(a.rings, point.longitude, point.latitude))),
    );
  }
  root.addEventListener('toggle', render);
  return {
    root,
    update(view, other) {
      first = view;
      second = other;
      render();
    },
  };
}
