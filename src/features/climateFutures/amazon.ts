import { amazonRisk } from './amazonRisk';
import { element } from '../../ui/dom';
import { report } from './oceanChanges';

function warming() {
  return [
    element(
      'p',
      {},
      'Dead trees release carbon as they burn or decay. Fewer growing trees take CO₂ out of the air. The extra CO₂ traps heat, putting surviving trees under more stress.',
    ),
    element(
      'p',
      {},
      'In 2010–2018, the southeastern Amazon released more carbon than it absorbed even after researchers excluded fire emissions. ',
      report('https://doi.org/10.1038/s41586-021-03629-6', 'Aircraft study (2021)'),
    ),
    element(
      'p',
      {},
      'One review suggests widespread dieback could add ',
      element('b', {}, 'up to 0.2°C'),
      ' of global warming compared with no dieback. This is an illustrative estimate with no target year. ',
      report('https://doi.org/10.1088/1748-9326/ae3cad', '2026 review'),
    ),
  ];
}

function rainfall() {
  return [
    element(
      'p',
      {},
      'Trees draw up water and release vapour through their leaves. Winds carry that moisture downwind. Fewer trees can mean less rain, increasing drought and fire risk in the remaining forest.',
    ),
    element(
      'p',
      {},
      'From 1980 to 2019, annual rainfall ',
      element('b', {}, 'fell 8–11% in the southern Amazon basin'),
      '. In the north it increased.',
    ),
    element(
      'p',
      {},
      'Researchers linked 52–72% of the southern decline to forest clearing locally and upwind. ',
      report('https://doi.org/10.1038/s41467-026-68361-z', 'Moisture tracking study (2026)'),
    ),
  ];
}

export function amazon(jump: (year: number) => void): ReturnType<typeof amazonRisk> {
  const study = amazonRisk(jump);
  const body = element('div', { 'aria-live': 'polite' });
  const heat = element('button', { type: 'button', class: 'climate-pick' }, 'Global warming');
  const rain = element('button', { type: 'button', class: 'climate-pick' }, 'Regional rainfall');
  function showRain(selected: boolean) {
    rain.setAttribute('aria-pressed', String(selected));
    heat.setAttribute('aria-pressed', String(!selected));
    body.replaceChildren(...(selected ? rainfall() : warming()));
  }
  heat.addEventListener('click', () => {
    showRain(false);
  });
  rain.addEventListener('click', () => {
    showRain(true);
  });
  showRain(false);
  const root = element(
    'details',
    { class: 'plan-metric amazon' },
    element('summary', {}, 'Why could Amazon trees die back?'),
    element(
      'p',
      {},
      'Dieback happens when trees die faster than the forest can replace them. Heat, longer dry seasons, fires and clearing can reinforce one another.',
    ),
    element(
      'div',
      { class: 'climate-row', role: 'group', 'aria-label': 'Amazon feedback' },
      heat,
      rain,
    ),
    body,
    element(
      'p',
      {},
      element('b', {}, 'Could the forest recover? '),
      'In wetter areas tree cover can return in years to decades. The original mix of species and ecosystem functions can take centuries to recover. ',
      report('https://doi.org/10.1038/s41586-023-06970-0', 'Amazon review (2024)'),
    ),
    element(
      'p',
      {},
      'For tropical forests globally, the IPCC has low confidence in abrupt tipping and medium confidence that changes could be irreversible for decades. ',
      report('https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-4/', 'IPCC AR6 · Table 4.10'),
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'These studies give no tipping date or local estimate. Keep their effects separate from the selected projections.',
    ),
    study.root,
  );
  return { root, update: study.update };
}
