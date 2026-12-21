import type { AmocProjections } from '../../data/amocProjections';
import type { ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';

interface View {
  scenario: ScenarioId;
  year: number;
  fields: { amoc: AmocProjections | null; amocFailed: boolean };
}

function sv(n: number): string {
  return n.toFixed(1).replace('-', '−');
}

export function atlanticOutlook(): { root: HTMLElement; update(view: View): void } {
  const value = element('strong');
  const spread = element('p', { class: 'climate-fine' });
  const root = element(
    'div',
    { class: 'plan-metric atlantic-outlook' },
    element('p', {}, 'Atlantic circulation (AMOC)', value),
    spread,
    element(
      'details',
      {},
      element('summary', {}, 'Basin-wide change vs 1860–1879'),
      element(
        'p',
        { class: 'climate-fine' },
        'Negative values mean weaker flow. Each Sv is a million cubic metres per second. The annual mean at 35°N and 1,000 m depth includes a spread of one standard deviation across models. This cannot tell us local impacts or the chance of collapse. See the AMOC tab for longer-term risks. ',
        element(
          'a',
          {
            href: 'https://catalogue.ceda.ac.uk/uuid/260df0db210143dcbecf3182e24817a3/',
            target: '_blank',
            rel: 'noopener noreferrer',
          },
          'IPCC AR6 Figure 9.10',
        ),
      ),
    ),
  );
  return {
    root,
    update({ scenario, year, fields }) {
      const path = fields.amoc?.scenarios.find((item) => item.name === scenario);
      const row = path?.points[year - 2015];
      if (!path || !row) {
        value.textContent = fields.amocFailed || fields.amoc ? 'Unavailable' : 'Loading…';
        spread.textContent = '';
        return;
      }
      const [, mean, low, high] = row;
      const count = year === 2100 ? path.models2100 : path.models;
      value.textContent = sv(mean) + ' Sv';
      spread.textContent = `${mean < 0 ? 'Weaker' : 'Stronger'} · ${String(count)} models · ${sv(low)} to ${sv(high)} Sv`;
    },
  };
}
