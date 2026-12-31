import { element as el } from '../../ui/dom';
import { groups, isContext, isGroup, jointAccount, hasIEA } from './historicRates';
import { liechtensteinMWh } from './historicGaps.json';
import fuels from './marshall.json';

export type Visit = (slot: number, code: string, year: number) => void;
const source = (href: string, title: string) =>
  el('a', { href, target: '_blank', rel: 'noopener' }, title + ' ↗');
const numberFormat = new Intl.NumberFormat('en');
const un = 'https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/05gn.pdf';
const definitions =
  'https://www.iea.org/files/2c90ff4a-8b1a-4df6-9649-cc5bfa35d527/WORLDBES_Documentation_July2026.pdf';
const iea = 'https://www.iea.org/data-and-statistics/data-tools/energy-statistics-data-browser';

export function credits(): HTMLDetailsElement {
  return el(
    'details',
    { class: 'energy-source' },
    el('summary', {}, 'Earlier balances and combined areas'),
    source(iea, 'IEA, Energy Statistics Data Browser, 2026'),
    ' · ',
    source('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0'),
    '. We summed energy sectors, excluding non-energy use, and calculated power. Combined areas use the sum of the member populations in UN WPP 2024. Their markers locate government seats from Natural Earth. These figures stay outside the UN totals. ',
    source(definitions, 'Territorial definitions'),
    el(
      'p',
      {},
      'This is a work derived by Histeclipse from IEA material and Histeclipse is solely liable and responsible for this derived work. The derived work is not endorsed by the IEA or its Member countries in any manner.',
    ),
  );
}

function marshall(body: HTMLElement, year: number, go: Go) {
  const years: Record<string, (typeof fuels.years)['2000']> = fuels.years;
  const row = years[String(year)];
  body.append(' Fuel surveys cover only part of final use. ');
  if (row)
    body.append(
      'Households used an estimated ' +
        String(row.householdKerosene) +
        ' t of kerosene and ' +
        String(row.householdLpg) +
        ' t of LPG. Commercial LPG repeats the household figure. Commercial kerosene is missing. The separate wood and coconut residue estimate is ' +
        numberFormat.format(row.biomass) +
        ' t. ',
    );
  else if (year === 1990)
    body.append(
      source(
        'https://documents1.worldbank.org/curated/en/799221468309258334/pdf/multi-page.pdf#page=59',
        '1990 study excluding the Kwajalein military enclave',
      ),
      ' ',
    );
  body.append(
    source(fuels.url, fuels.source),
    ' · ',
    source(fuels.licence, 'Selected figures reorganised under CC BY-NC-SA 4.0'),
  );
  for (const y of [2000, 2005, 2010]) if (y !== year) go('View fuels · ' + String(y), 'MHL', y);
}
type Go = (title: string, code: string, year: number) => void;

function local(body: HTMLElement, code: string, year: number, go: Go) {
  if (code === 'MHL') {
    marshall(body, year, go);
    return;
  }
  if (code === 'LIE') {
    const value = liechtensteinMWh[year - 1990];
    if (value !== undefined)
      body.append(
        ' Local consumption or imports · ' +
          numberFormat.format(value) +
          ' MWh. Fuel for power generation and the resulting electricity can both be counted. Swiss oil statistics include Liechtenstein. ',
        source(
          'https://www.statistikportal.li/de/publikation/551-energie/2025/01/v-1/p47682',
          'Amt für Statistik, Energie 2025, table 551.101',
        ),
        ' · ',
        source('https://creativecommons.org/licenses/by/4.0/', 'Annual selection, CC BY 4.0'),
        ' ',
      );
  } else if (code === 'MCO')
    body.append(
      ' France includes Monaco. The local report uses a different heat convention. ',
      source(
        'https://unfccc.int/sites/default/files/resource/BTR%201_Monaco.pdf#page=35',
        'Monaco report',
      ),
      ' ',
    );
  else if (code === 'SMR')
    body.append(
      ' Italy includes San Marino. The local electricity account covers only one energy carrier. ',
      source(
        'https://www.autoritaenergia.sm/on-line/home/autorita/mission/pen/piano-energetico-nazionale/documento36152746.html#page=74',
        'San Marino electricity',
      ),
      ' ',
    );
  else
    body.append(
      ' Italy includes the Holy See. The Vatican City report lists electricity and gas separately. ',
      source(
        'https://unfccc.int/sites/default/files/resource/Vatican%20City%20State%20BTR%20-%20December%202024.pdf#page=20',
        'Vatican City report',
      ),
      ' ',
    );
  body.append(source(un, 'UN scope'));
  if (code === 'LIE') go('See Switzerland', 'CHE', year);
  else if (code === 'MCO') go('See France', 'FRA', year);
  else go('See Italy', 'ITA', year);
}

function ukraine(body: HTMLElement, year: number) {
  if (year === 2019 || year === 2020)
    body.append(
      ' The adjustment combines measurement and territory differences. It is our assumption. ',
      source(
        year === 2019
          ? 'https://stat.gov.ua/sites/default/files/2026-09/zb_chnas_20.pdf#page=6'
          : 'https://stat.gov.ua/sites/default/files/2026-09/zb_chnas_21.pdf#page=7',
        'Ukrstat population',
      ),
      ' · ',
      source(
        'https://ird.gov.ua/irdp/p20220041.pdf#page=25',
        'Benchmark gap, Dolishniy Institute 2022',
      ),
      ' · ',
      source('https://creativecommons.org/licenses/by/4.0/', 'Ukrstat CC BY 4.0'),
    );
  body.append(
    ' ',
    year <= 2020
      ? source(
          'https://stat.gov.ua/sites/default/files/2026-10/zb_per_20.pdf#page=5',
          'Energy scope',
        )
      : source(
          'https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/metadata.pdf#page=101',
          'UN estimation notes',
        ),
  );
}

function widerArea(body: HTMLElement, code: string, year: number, go: Go) {
  if (code === 'NAM' && year === 1990)
    body.append(
      ' The IEA includes Namibia in a regional total for this year. ',
      source(definitions, 'IEA scope'),
    );
  if (year < 1992 && ['MNP', 'FSM', 'PLW'].includes(code))
    body.append(
      ' The UN groups these islands with the other Pacific Trust Territory areas through 1991. There is no separate allocation here. ',
      source(un, 'UN scope'),
    );
  if ((code === 'BLM' || code === 'MAF') && year < 2011) body.append(' ', source(un, 'UN scope'));
  if (code === 'TLS' && year < 2002) {
    body.append(' ', source(un, 'UN scope'));
    go('See Indonesia', 'IDN', year);
  }
}

export function addNotes(
  body: HTMLDetailsElement,
  code: string,
  year: number,
  slot: number,
  visit: Visit,
): void {
  const go: Go = (title, target, y) => {
    const b = el('button', { type: 'button' }, title);
    b.onclick = () => {
      visit(slot, target, y);
    };
    body.append(b);
  };
  if (isContext(code)) {
    local(body, code, year, go);
    return;
  }
  if (code === 'UKR' && year >= 2014) {
    ukraine(body, year);
    if (year === 2019 || year === 2020) body.open = true;
  }
  widerArea(body, code, year, go);
  if (isGroup(code)) body.open = true;
  const group = jointAccount(code, year);
  if (group) go('View ' + groups[group], group, year);
  if (hasIEA(code, year)) body.append(' ', source(iea, 'IEA sector balances'));
  else if (isGroup(code)) {
    body.append(' This combined account ended. ');
    const successor = { ANT: 'CUW', XSD: 'SDN', XET: 'ETH', XSM: 'SRB' }[code];
    go('View a successor · ' + successor, successor, year);
  }
}
