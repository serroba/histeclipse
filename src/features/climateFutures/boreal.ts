import { element } from '../../ui/dom';
import { report } from './oceanChanges';

const south = {
  label: 'Southern dieback',
  change:
    'Heat and drought stress trees. Insects and repeated fires can kill them before a new generation takes hold. Grassland can replace forest.',
  climate:
    'Burning and decay release carbon, adding to global warming. Open ground can expose more snow and reflect more sunlight, which has a cooling effect.',
  observed: 'Tree cover declined along the southern boundary.',
  range: '1.4–5°C',
};
const north = {
  label: 'Northern spread',
  change:
    'Longer growing seasons can let trees establish farther into tundra. It can take decades for seedlings to become a forest.',
  climate:
    'Growing trees store carbon. But dark branches hide bright snow and absorb more sunlight, which can amplify Arctic warming.',
  observed:
    'Tree cover increased most inside the northern forest. Researchers found little change beyond its northern edge.',
  range: '1.5–7.2°C',
};

export function boreal(): HTMLDetailsElement {
  const result = element('div', { 'aria-live': 'polite' });
  const edges = [south, north];
  const controls = edges.map((edge) => {
    const button = element('button', { type: 'button', class: 'climate-pick' }, edge.label);
    button.addEventListener('click', () => {
      select(edge);
    });
    return button;
  });
  function select(edge: typeof south) {
    controls.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(edges[i] === edge));
    });
    result.replaceChildren(
      element('p', {}, edge.change),
      element('p', {}, edge.climate),
      element(
        'p',
        {},
        report('https://doi.org/10.1038/s41467-023-39092-2', 'North America · 2000–2019'),
        ' ',
        edge.observed,
      ),
      element(
        'p',
        {},
        element('b', {}, edge.range + ' of global warming'),
        ' above pre-industrial levels is one review’s proposed tipping range. A shift could take around a century once triggered. ',
        report('https://doi.org/10.1126/science.abn7950', '2022 review'),
        ' · ',
        report(
          'https://www.pik-potsdam.de/en/output/infodesk/tipping-elements/tipping-elements',
          'Potsdam Institute',
        ),
      ),
    );
  }
  select(south);
  return element(
    'details',
    { class: 'plan-metric boreal' },
    element('summary', {}, 'Where could boreal forests shift?'),
    element(
      'p',
      {},
      'Boreal forests stretch across northern North America and Eurasia. Trees can die along one edge faster than they spread at the other.',
    ),
    element(
      'div',
      { class: 'climate-row', role: 'group', 'aria-label': 'Forest edge' },
      ...controls,
    ),
    result,
    element(
      'p',
      {},
      'The ',
      report('https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-4/', 'IPCC (Table 4.10)'),
      ' has low confidence in abrupt tipping and medium confidence that changes could be irreversible for decades. Land use affects whether gains offset losses.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'Thresholds remain uncertain. These ranges give no tipping date, probability or estimate for the selected location and pathways.',
    ),
  );
}
