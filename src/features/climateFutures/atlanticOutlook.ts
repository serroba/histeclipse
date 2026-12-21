import { element } from '../../ui/dom';
import { atlanticReading, type AtlanticView } from './readings';

export function atlanticOutlook(): { root: HTMLElement; update(view: AtlanticView): void } {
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
    update(view) {
      const sample = atlanticReading(view);
      value.textContent = sample.value;
      spread.textContent = sample.note;
    },
  };
}
