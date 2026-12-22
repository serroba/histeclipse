import { collapseTest } from './collapseTest';
import { element } from '../../ui/dom';
import { insideWrapped } from '../../util/polygons';
import { coordinates } from './coordinates';
import type { ClimateView } from './panel';
import { once, type Area } from './regional';

type Focus = Pick<ClimateView, 'regions' | 'point' | 'picked'>;

// The Atlas locates a related assessment. Its outline does not bound the effect.
const slowdown: Readonly<Record<string, string>> = {
  ENA: 'Northeast coast of North America · Changes in currents can raise coastal sea level further (medium confidence). Avoid adding this to the regional sea-level projection a second time.',
  NEU: 'Northern Europe · Storms could become more frequent (medium confidence). Local wind speeds remain uncertain.',
  NAO: 'North Atlantic · Less heat travels north. Marine productivity could fall (medium confidence), affecting the base of the food web.',
  WAF: 'Sahel · Summer rainfall could decrease (high confidence). The Sahel covers only part of this Atlas region.',
  SAS: 'South Asia · Summer rainfall could decrease (medium confidence). Other effects of warming can push rainfall in the opposite direction.',
  CAR: 'Atlantic basin · Fewer tropical cyclones could form (medium confidence). That alone says little about landfalls or storm intensity here.',
};

export function amocRegions(): { root: HTMLElement; update: (next: Focus | null) => void } {
  const stress = collapseTest();
  const pin = element('small');
  const region = element('h3');
  const effect = element('p');
  const root = element(
    'section',
    { class: 'amoc-regions', 'aria-label': 'Regional AMOC effects' },
    pin,
    region,
    element('strong', {}, 'If the AMOC weakens substantially'),
    effect,
    element(
      'small',
      {},
      'Regional effects in addition to background warming. No local estimate for a specific year or SSP. ',
      element(
        'a',
        {
          href: 'https://www.ipcc.ch/srocc/chapter/summary-for-policymakers/',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'IPCC ocean report · §6.7',
      ),
    ),
    stress.root,
  );
  let current: Focus | null = null;
  const index = once<Area>(render);
  function render() {
    if (!current) return;
    const { point, picked, regions } = current;
    const { latitude, longitude } = point;
    pin.textContent =
      (picked ? 'Pin · ' : 'Centre · ') +
      coordinates(Number(latitude.toFixed(2)), Number(longitude.toFixed(2)));
    const areas = regions ? index(regions) : null;
    const match = areas?.find((a) => insideWrapped(a.rings, longitude, latitude));
    region.textContent =
      match?.name ??
      (areas === undefined
        ? 'Finding region…'
        : areas === null
          ? 'Atlas unavailable'
          : 'Outside the Atlas regions');
    stress.update(match?.id);
    effect.textContent = match
      ? (slowdown[match.id] ??
        'No assessment of weakening here. Try the North Atlantic, northern Europe, eastern North America, the Caribbean, West Africa or South Asia.')
      : '';
  }
  return {
    root,
    update(next) {
      current = next;
      render();
    },
  };
}
