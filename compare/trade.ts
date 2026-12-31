import * as v from 'valibot';
import { Balance, countryBalances } from '../src/data/countryBalances';
import { retryingFetch } from '../src/util/fetchJson';
import { element as el } from '../src/ui/dom';
import { fmt, p } from './helpers';

const read = countryBalances(retryingFetch(fetch));
const cache = new Map<string, Promise<v.InferOutput<typeof Balance>>>();
const inputs = {
  primaryProduction: 'Primary production',
  imports: 'Imports',
  exports: 'Exports',
  stockChanges: 'Stock draw',
  marineBunkers: 'Shipping',
  aviationBunkers: 'Aviation',
  supply: 'Domestic supply',
};
const carriers = {
  electricity: 'Electricity',
  heat: 'Supplied heat',
  gas: 'Natural gas',
  oilProducts: 'Oil products',
  biofuelsWaste: 'Biofuels and waste',
  primaryCoalPeat: 'Coal and peat',
  coalPeatProducts: 'Coal and peat products',
  primaryOil: 'Primary oil',
};

function detail(file: v.InferOutput<typeof Balance>, year: number, final: number) {
  const at = (k: string) => file.series[k]?.tj[year - file.first] ?? null;
  if (at('final') !== final) throw new Error('Unmatched year');
  const production = at('primaryProduction'),
    imports = at('imports');
  const share =
    production !== null &&
    imports !== null &&
    production >= 0 &&
    imports >= 0 &&
    production + imports > 0
      ? fmt((100 * imports) / (production + imports), 1) + '% imported'
      : 'Import share unavailable';
  function quantities(title: string, items: Record<string, string>, percent: boolean) {
    const body = el('tbody');
    for (const [key, name] of Object.entries(items)) {
      const value = at(key);
      const note = file.series[key]?.notes[year];
      const estimate = file.series[key]?.estimates.includes(year) === true;
      const label = el('th', { scope: 'row' }, name + (estimate ? ' (est.)' : ''));
      if (note !== undefined) label.append(el('small', {}, note));
      body.append(
        el(
          'tr',
          {},
          label,
          el(
            'td',
            {},
            value === null
              ? '—'
              : percent
                ? fmt((value / final) * 100, 1) + '%'
                : fmt(value / 1000, 2),
          ),
        ),
      );
    }
    return el('table', {}, el('caption', {}, title), body);
  }
  return el(
    'div',
    {},
    el('h2', {}, share + ' · ' + String(year)),
    p(
      'Imports as a share of production plus imports, before exports, bunkers and stock changes. Re-exports count. This cannot measure dependence.',
    ),
    quantities('Supply flows · PJ', inputs, false),
    p(
      'Deductions have a minus sign. Positive stock draws add supply. Dashes indicate missing figures.',
    ),
    quantities(final > 0 ? 'Shares of final energy' : 'Final energy · PJ', carriers, final > 0),
    el('small', {}, file.credit + '. ' + file.licence),
  );
}

export function addTrade(card: HTMLElement, area: string, year: number, final: number): void {
  const panel = el('details');
  const label = el('summary', {}, 'Energy imports and fuel mix');
  const output = el('div');
  panel.append(label, output);
  card.append(panel);
  function show() {
    let data = cache.get(area);
    if (!data) {
      data = read(area)
        .then((raw) => {
          const file = v.parse(Balance, raw);
          if (file.area !== area) throw new Error('Wrong area');
          return file;
        })
        .catch((error: unknown) => {
          cache.delete(area);
          throw error;
        });
      cache.set(area, data);
    }
    output.textContent = 'Loading UN balance…';
    void data
      .then((file) => {
        output.replaceChildren(detail(file, year, final));
      })
      .catch(() => {
        const retry = el('button', { type: 'button' }, 'Retry');
        retry.onclick = show;
        output.replaceChildren(p('Matched balance unavailable. '), retry);
      });
  }
  panel.ontoggle = () => {
    if (panel.open) show();
  };
}
