import { localContext } from './habitatRegions';
import { element } from '../../ui/dom';
import { insideWrapped } from '../../util/polygons';
import { report } from './oceanChanges';
import { once, type Area } from './regional';
import { mapReading, type PlaceView } from './readings';
import { pathName } from './pathName';

// IPCC AR6 WGII 2.5.1.3, Figure 2.7.
function path(view: PlaceView) {
  const { level, scenario } = view;
  const title = element('b', {}, ...pathName(scenario), ' · ');
  if (!level) return element('p', {}, title, 'Before the first 1.5°C milestone.');
  const heat = mapReading(view, 'temperature');
  const rain = mapReading(view, 'precipitation');
  const median = { 1.5: 9, 2: 10, 3: 12, 4: 13 }[level];
  return element(
    'div',
    {},
    element('p', {}, title, String(level) + '°C global warming'),
    element('p', {}, 'Here · Air temperature ' + heat.value + ' · Rainfall ' + rain.value),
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
  const paths = element('div', { class: 'habitat-paths' });
  const root = element(
    'details',
    { class: 'period-comparison plan-metric biodiversity' },
    element('summary', {}, 'Habitat and biodiversity risks'),
    region,
    element(
      'p',
      {},
      'Climate shifts can move suitable habitat out of reach. On land, connected habitats help species move.',
    ),
    paths,
    element(
      'p',
      { class: 'climate-fine' },
      'Each path uses its highest global milestone reached by the selected year. Air temperature and rainfall use the nearest 1° sample against 1850–1900. A dash means no reading.',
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
