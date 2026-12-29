import { element } from '../../ui/dom';
import { insideWrapped } from '../../util/polygons';
import { report } from './oceanChanges';
import { once, type Area } from './regional';
import type { PlaceView } from './readings';

type View = Pick<PlaceView, 'regions' | 'point' | 'year'>;
type Finding = [malaria: string, dengue: string];

// Figure 2 and accompanying text. The Atlas only helps choose a nearby example.
const findings: Partial<Record<string, Finding>> = {
  SAS: ['Shorter on the Indian subcontinent.', 'Shorter on the Indian subcontinent.'],
  SEA: [
    'Shorter in Southeast Asia, longer in parts of Indonesia.',
    'Longer in parts of Southeast Asia.',
  ],
  EAS: ['Longer in parts of East Asia.', 'Longer in East Asia.'],
  ENA: ['Longer in the northeastern US.', 'Longer in the northeastern US.'],
  WAF: [
    'Shorter in parts of sub-Saharan Africa.',
    'Shorter in the Sahel, longer elsewhere in sub-Saharan Africa.',
  ],
  NEAF: ['Longer in the Horn of Africa.', 'Longer in parts of sub-Saharan Africa.'],
  MDG: ['Longer in Madagascar.', 'Longer in parts of sub-Saharan Africa.'],
  NSA: ['Shorter in northern South America.', 'Longer in northern South America.'],
  NAU: ['Shorter in northern Australia.', 'Regional example unavailable.'],
  EAU: ['Longer in eastern Australia.', 'Regional example unavailable.'],
  SCA: ['Regional example unavailable.', 'Longer in Central America.'],
  NCA: ['Longer on the Mexican Plateau.', 'Longer in Central America.'],
  MED: [
    'Longer in northern Italy and the Balkans.',
    'Models disagree on increases in continental Europe.',
  ],
};

function comparison(region: Area | undefined) {
  const pair = region && findings[region.id];
  if (!pair)
    return element('p', {}, 'Regional comparison unavailable here. A gap does not mean zero risk.');
  return element(
    'div',
    {},
    element('b', {}, region.name + ' · Regional examples'),
    element('p', {}, element('b', {}, 'Malaria · '), pair[0]),
    element('p', {}, element('b', {}, 'Dengue · '), pair[1]),
  );
}

export function diseaseSeasons(jump: (year: number) => void): {
  root: HTMLDetailsElement;
  update: (view: View) => void;
} {
  const body = element('div', { 'aria-live': 'polite' });
  const action = element('button', { type: 'button' });
  const root = element(
    'details',
    { class: 'period-comparison plan-metric disease-seasons' },
    element('summary', {}, 'Could malaria and dengue seasons shift?'),
    element(
      'p',
      { class: 'climate-fine' },
      'Changes in months per year with weather suitable for transmission. A longer season can increase exposure. Prevention, housing and health care affect how many people fall ill.',
    ),
    element('p', { class: 'climate-fine' }, element('b', {}, '2070–2099 vs 1970–1999')),
    action,
    body,
    element(
      'p',
      { class: 'climate-fine' },
      'One study compared six climate and population scenarios. These examples cover broader areas. Estimates for this pin or the selected pathways are unavailable. ',
      report('https://doi.org/10.1016/S2542-5196(21)00132-7', 'Study · Fig. 2'),
      ' · ',
      report('https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-7/', 'IPCC health assessment'),
    ),
  );
  let view: View | undefined;
  let previous: number | undefined;
  const index = once<Area>(render);
  function render() {
    if (!root.open || !view) return;
    const { year, regions, point } = view;
    const inside = year >= 2070 && year <= 2099;
    if (!inside) previous = undefined;
    action.hidden = inside && previous === undefined;
    action.textContent = previous === undefined ? 'See 2070–2099' : 'Back to ' + String(previous);
    action.onclick = () => {
      if (inside) jump(previous ?? year);
      else {
        previous = year;
        jump(2085);
      }
    };
    if (!inside) {
      body.textContent = 'Selected year outside the study comparison.';
      return;
    }
    const areas = regions ? index(regions) : null;
    if (!areas) {
      body.textContent = areas === null ? 'Atlas unavailable.' : 'Finding region…';
      return;
    }
    const region = areas.find((area) => insideWrapped(area.rings, point.longitude, point.latitude));
    body.replaceChildren(comparison(region));
  }
  root.addEventListener('toggle', render);
  return {
    root,
    update(next) {
      view = next;
      render();
    },
  };
}
