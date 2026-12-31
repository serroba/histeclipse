import { US_ENERGY, SWEDEN, ENERGY_RATES, PRODUCTION } from '../../data/energyDownloads';
import { element } from '../../ui/dom';

export function usHistory(): HTMLDetailsElement {
  const link = (href: string, text: string) =>
    element('a', { href, target: '_blank', rel: 'noopener' }, text);
  return element(
    'details',
    { class: 'energy-source' },
    element('summary', {}, 'US energy history · 1635–2025'),
    element(
      'p',
      {},
      'Selected years only. In 1800 we have estimates for wind, water and coal. The nearest wood figures are decade averages. There is no national total for that year.',
    ),
    element(
      'p',
      {},
      'Territories and fuel definitions change. EIA primary consumption, reconstructed inputs and UN balances use different units and scopes. Keep them separate.',
    ),
    element(
      'p',
      {},
      'US EIA, UNdata and UNSD. Selected inputs from ',
      link('https://doi.org/10.3390/en7127955', 'O’Connor and Cleveland’s study'),
      ', ',
      link(US_ENERGY.licence, 'CC BY 4.0'),
      '.',
    ),
    link(US_ENERGY.notes, 'Units, credits and codes'),
    ' · ',
    link(US_ENERGY.csv, 'US history (CSV)'),
  );
}

export function coverageNotes(): HTMLDetailsElement {
  return element(
    'details',
    { class: 'energy-source' },
    element('summary', {}, 'How the figures differ'),
    element(
      'p',
      {},
      'Primary energy counts supply before conversion. The country map counts what reaches end users. Subtracting the two cannot tell us how much was lost.',
    ),
    element(
      'p',
      {},
      element(
        'a',
        { href: 'https://doi.org/10.1186/s13705-019-0193-4', target: '_blank', rel: 'noopener' },
        'Erker and colleagues',
      ),
      ', citing Grübler, give a rounded estimate for 1800. It includes traditional biomass such as firewood. The annual figures exclude it. Between 1800 and 1965 we show only two published estimates. Permission to republish the fuller reconstruction is unconfirmed. We never fill the gaps.',
    ),
    element(
      'p',
      {},
      'Energy Institute Statistical Review of World Energy 2026, processed by Our World in Data. One exajoule (EJ) is about 278 terawatt-hours. Dividing the published total in terawatt-hours by the hours in that year gives terawatts (TW). For average watts per person we use the World Bank population and the hours in each year.',
    ),
    element(
      'a',
      { href: './data/#world-energy', target: '_blank', rel: 'noopener' },
      'Sources and data',
    ),
  );
}

export function sweden(): HTMLDetailsElement {
  return element(
    'details',
    { class: 'energy-source' },
    element('summary', {}, 'Swedish energy balances · 1970–2025'),
    element(
      'p',
      {},
      'Wind is grouped with hydropower through 1989. The early oil supply includes international aviation. Two dots indicate missing data. Keep the UN figures in TJ separate from the national series in TWh.',
    ),
    element(
      'p',
      {},
      'Bearbetad statistik från Energimyndighetens webbplats. We aligned and translated the tables and added separate UNdata and UNSD figures.',
    ),
    element(
      'a',
      { href: SWEDEN.notes, target: '_blank', rel: 'noopener' },
      'Swedish sources and units',
    ),
    ' · ',
    element('a', { href: SWEDEN.csv, target: '_blank', rel: 'noopener' }, 'Sweden (CSV)'),
  );
}

export function production(): HTMLDetailsElement {
  return element(
    'details',
    { class: 'energy-source' },
    element('summary', {}, 'World production · 1900–1964'),
    element(
      'p',
      {},
      'How much primary energy did the world produce? Seven sources have annual estimates in million tonnes of oil equivalent. Five more, including biomass and waste, are blank. This partial total cannot fill the gaps in supply.',
    ),
    element(
      'p',
      {},
      element(
        'a',
        { href: PRODUCTION.source, target: '_blank', rel: 'noopener' },
        '1991 tables by Etemad and Luciani',
      ),
      ' via theshiftdataportal.org, accessed 30 December 2026. We combined two exports under CC BY-SA 3.0.',
    ),
    element(
      'a',
      { href: PRODUCTION.notes, target: '_blank', rel: 'noopener' },
      'Coverage and terms',
    ),
    ' · ',
    element('a', { href: PRODUCTION.csv, target: '_blank', rel: 'noopener' }, 'Production (CSV)'),
  );
}

export function rates(): HTMLDetailsElement {
  return element(
    'details',
    { class: 'energy-source' },
    element('summary', {}, 'Energy per person · US and Sweden'),
    element(
      'p',
      {},
      'These annual averages describe a whole economy. US primary consumption starts in 1949. Swedish supply and final use start in 1970 and include international aviation through 1989. Compare each account over time.',
    ),
    element(
      'p',
      {},
      'We divided annual energy by residents and seconds in the year. We use US Census counts through 1979 to exclude military personnel abroad. The 1997 World Bank figure exceeds the Census count by 10,000.',
    ),
    element(
      'p',
      {},
      'US EIA, Census Bureau and World Bank WDI. Bearbetad statistik från Energimyndighetens webbplats.',
    ),
    element(
      'a',
      { href: ENERGY_RATES.notes, target: '_blank', rel: 'noopener' },
      'Population choices and credits',
    ),
    ' · ',
    element(
      'a',
      { href: ENERGY_RATES.csv, target: '_blank', rel: 'noopener' },
      'Watts per person (CSV)',
    ),
  );
}

export function benchmarks(go: (year: number) => void): {
  nav: HTMLElement;
  credit: HTMLElement;
  biomass: HTMLElement;
  show(year: number): void;
} {
  const buttons = [1800, 1900, 1950].map((year) => {
    const button = element('button', { type: 'button' }, String(year));
    button.onclick = () => {
      go(year);
    };
    return button;
  });
  const nav = element(
    'div',
    { class: 'world-years', role: 'group', 'aria-label': 'Separate historical estimates' },
    element('span', {}, 'Estimates'),
    ...buttons,
  );
  const credit = element(
    'p',
    { class: 'energy-source' },
    'Adapted from ',
    element(
      'a',
      { href: 'https://doi.org/10.34659/eis.2026.97.2.1271', target: '_blank', rel: 'noopener' },
      'Bożena Horbaczewska, Energy in economics, p. 2',
    ),
    ', citing a 2022 study by Smil. © 2026 Economics and Environment. Both estimates remain under ',
    element(
      'a',
      {
        href: 'https://creativecommons.org/licenses/by-sa/4.0/',
        target: '_blank',
        rel: 'noopener',
      },
      'CC BY-SA 4.0',
    ),
    '.',
  );
  const biomass = element(
    'p',
    { class: 'energy-source' },
    'Separately, ',
    element(
      'a',
      { href: 'https://doi.org/10.13128/Substantia-700', target: '_blank', rel: 'noopener' },
      'Vaclav Smil’s 2019 study, p. 70',
    ),
    ', puts traditional biomass at about half of world primary energy in 1900. The two accounts may count fuels differently. Adapted under ',
    element('a', { href: US_ENERGY.licence, target: '_blank', rel: 'noopener' }, 'CC BY 4.0'),
    '.',
  );
  return {
    nav,
    credit,
    biomass,
    show(year: number) {
      buttons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.textContent === String(year)));
      });
      credit.hidden = year !== 1900 && year !== 1950;
      biomass.hidden = year !== 1900;
    },
  };
}
