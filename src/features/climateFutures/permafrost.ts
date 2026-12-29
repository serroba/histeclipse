import { thawWarming } from './thawWarming';
import { element } from '../../ui/dom';
import { report } from './oceanChanges';

const processes = [
  [
    'Gradual thaw',
    'Over years to decades, the layer that thaws each summer reaches deeper. Microbes break down newly exposed organic matter, releasing CO₂. Waterlogged soil can also release methane.',
  ],
  [
    'Abrupt thaw',
    'Where underground ice melts, land can sink within months to years. Ponds can trap heat, deepen thaw and favour methane production. Wildfire can speed thaw by stripping away insulating plants and soil.',
  ],
] as const;

export function permafrost(): HTMLDetailsElement {
  const description = element('p', { 'aria-live': 'polite' });
  const buttons = processes.map(([name], i) => {
    const button = element('button', { type: 'button', class: 'climate-pick' }, name);
    button.addEventListener('click', () => {
      select(i);
    });
    return button;
  });
  function select(index: number) {
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(index === i));
    });
    description.textContent = processes[index]?.[1] ?? '';
  }
  select(0);
  return element(
    'details',
    { class: 'plan-metric permafrost' },
    element('summary', {}, 'What happens as permafrost thaws?'),
    element(
      'p',
      {},
      'Permafrost is ground that stays at or below 0°C for at least two years. As it thaws, it can release greenhouse gases that trap more heat and drive further thaw.',
    ),
    element(
      'div',
      { class: 'climate-row', role: 'group', 'aria-label': 'Thaw process' },
      ...buttons,
    ),
    description,
    element(
      'p',
      {},
      report('https://doi.org/10.1007/s40641-025-00204-3', 'Thaw processes (2025)'),
      ' · ',
      report(
        'https://www.pik-potsdam.de/en/output/infodesk/tipping-elements/tipping-elements',
        'Potsdam Institute',
      ),
    ),
    element(
      'p',
      {},
      element('b', {}, 'Is there a tipping point? '),
      'A local collapse can be irreversible. Potsdam researchers flag a risk of widespread abrupt thaw. A ',
      report('https://doi.org/10.1038/s41558-024-02011-4', '2024 review'),
      ' found that loss across the Arctic rises roughly in step with warming. No single Arctic-wide threshold is established.',
    ),
    element(
      'p',
      {},
      element('b', {}, 'IPCC assessment · 2100. '),
      'For each degree of global warming, thaw could release about 18 billion tonnes of carbon as CO₂ by 2100 (5th–95th percentiles, 3.1–41 billion). This excludes methane.',
    ),
    element(
      'p',
      {},
      'Plants can take up carbon, so the net change remains uncertain. The IPCC has high confidence that permafrost carbon loss is irreversible for centuries. Models suggest thaw alone cannot drive runaway warming.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'Global feedback only. No estimate for this pin or selected emissions pathways. ',
      report('https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-4/', 'IPCC AR6 · Table 4.10'),
      ' · ',
      report('https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-5/', 'FAQ 5.2 and Fig. 5.29'),
    ),
    thawWarming(),
  );
}
