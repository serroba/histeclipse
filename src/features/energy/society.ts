import { SOCIETY } from '../../data/energyDownloads';
import { loadComparison, type Comparison } from '../../data/energySociety';
import type { WorldAccount } from '../../data/worldYears';
import { element } from '../../ui/dom';
import { elementAt } from '../../util/arrays';
import type { Fetch } from '../../util/fetchJson';
import { productionChart } from './productionChart';

const link = (href: string, label: string) =>
  element('a', { href, target: '_blank', rel: 'noopener' }, label);
const sources = () => link(SOCIETY.notes, 'Sources and terms');
const comparisons = {
  uses: {
    summary: 'EU27 · From final to useful energy',
    label: 'Useful per 100 final units',
    format: (v: number) => v.toFixed(1),
    scope:
      'Compare 24 end uses across the same 27 EU countries, 2000–2021. The Joint Research Centre models what equipment delivers from the energy it receives.',
    limit:
      'Cooling can exceed 100 because the output measures heat removed. These ratios describe one end use at a time. They cannot measure total energy efficiency or work at a plough.',
    credit: 'JRC · End uses',
    more: () => link(SOCIETY.totals, 'Four group totals (CSV)'),
  },
  returns: {
    summary: 'World · Energy return on fossil fuels',
    label: 'Final energy return',
    format: (v: number) => v.toFixed(2) + '×',
    scope:
      'How many units of fuel, electricity and heat did one unit invested deliver? The model includes direct and indirect energy costs from 1971 to 2020.',
    limit:
      'The model excludes capital costs. It averages returns across products, so the 100-unit example cannot tell us total world energy left over. Primary, final and useful amounts overlap.',
    credit: 'Aramendia and colleagues · Returns',
    more: () => link(SOCIETY.stages, 'Compare stages (CSV)'),
  },
  dietary: {
    summary: 'World · Food available and dietary needs',
    label: 'Daily supply per person',
    format: (v: number) => v.toLocaleString('en') + ' kcal',
    scope:
      'FAO Food Security estimates, 2000–2024. In 2024 this series gives 3,026 kcal per person per day. The separate Food Balances chart gives 3,024.16. The releases differ by more than rounding.',
    limit:
      'Needs depend on the population mix. Averages cannot show who ate enough or how much food went to waste. The difference between supply and need cannot establish a surplus.',
    credit: 'FAO · Supply and requirements',
    more: () => link('https://www.fao.org/faostat/en/#data/FS', 'Food Security indicators'),
  },
};

function chartFor(key: Comparison, data: Awaited<ReturnType<typeof loadComparison>>) {
  const { first, last, choices } = data;
  const info = comparisons[key];
  const selector = element('select', { 'aria-label': 'EU27 end use', hidden: '' });
  const plot = element('div');
  const yearLabel = element('strong');
  const amount = element('strong');
  const detail = element('div');
  let selectedYear = last;
  function draw() {
    const points = elementAt(choices, Math.max(0, selector.selectedIndex)).points;
    const chart = productionChart(
      { first, last, output: points.map((p) => p.value) },
      info.format,
      info.label + ' year',
      show,
    );
    function show(year: number) {
      selectedYear = year;
      yearLabel.textContent = String(year) + ' · ' + info.label;
      amount.textContent = chart.show(year);
      detail.textContent = elementAt(points, year - first).detail;
    }
    show(selectedYear);
    plot.replaceChildren(chart.root);
  }
  if (choices.length > 1) {
    selector.hidden = false;
    for (const { label } of choices) selector.append(element('option', {}, label));
    selector.selectedIndex = choices.findIndex((s) => s.label === 'Households · Space heating');
    selector.onchange = draw;
  }
  draw();
  return element(
    'div',
    {},
    selector,
    element('div', { class: 'energy-reading', 'aria-live': 'polite' }, yearLabel, amount),
    detail,
    plot,
  );
}
interface Loader {
  fetchJson: Fetch;
  base: string;
}
function comparison(key: Comparison, loader: Loader) {
  const info = comparisons[key];
  const content = element('div');
  const panel = element(
    'details',
    { class: 'labour-history' },
    element('summary', {}, info.summary),
    element('p', {}, info.scope),
    content,
    element('p', {}, info.limit),
    link(SOCIETY[key], info.credit + ' (CSV)'),
    ' · ',
    info.more(),
    ' · ',
    sources(),
  );
  let requested = false;
  panel.ontoggle = () => {
    if (!panel.open || requested) return;
    requested = true;
    content.textContent = 'Loading comparison…';
    void loadComparison(loader.fetchJson, loader.base, key)
      .then((data) => {
        content.replaceChildren(chartFor(key, data));
      })
      .catch(() => {
        requested = false;
        content.textContent = 'Comparison unavailable. Close and reopen to retry.';
      });
  };
  return panel;
}

function indicators() {
  return element(
    'details',
    {},
    element('summary', {}, 'Spending, productivity and living standards'),
    element(
      'p',
      {},
      'In 2020, world energy supply fell 4.29% and real GDP fell 2.81% at purchasing power parity. GDP per unit of energy rose 1.55% as the economy shrank. Supply excludes traditional biomass. Both totals regained their 2019 levels in 2021, but remained below their earlier growth paths in 2025.',
    ),
    element(
      'p',
      {},
      'US highway accounts include traffic services in maintenance. European government accounts put debt transactions under general public services. These spending figures cannot tell us how much energy went into upkeep or administration.',
    ),
    element(
      'p',
      {},
      'From 2000 to 2024, life expectancy and real consumption per person rose in all seven countries studied. Most governance estimates had overlapping uncertainty intervals. These examples cannot measure the complexity of a society or predict its collapse.',
    ),
    link(SOCIETY.indicators, 'Six comparison tables (ZIP)'),
    ' · ',
    link(SOCIETY.methods, 'Coverage, checks and credits'),
  );
}

function regionalFood() {
  return element(
    'details',
    {},
    element('summary', {}, 'US food supply · 1909–1999'),
    element(
      'p',
      {},
      'USDA estimates 3,400 kcal per person per day in 1909–1919 and 3,100 in the 1950s. The nine averages describe food available across the United States. The first covers eleven years.',
    ),
    element(
      'p',
      {},
      'USDA estimates exceed the older FAO figures by 84 to 109 kcal per person per day across three overlapping decades. Keep the series separate.',
    ),
    link(SOCIETY.us, 'USDA · Nine periods (CSV)'),
    ' · ',
    link(SOCIETY.overlap, 'Compare 1970–1999 (CSV)'),
    ' · ',
    sources(),
  );
}

function romanFuel() {
  return element(
    'details',
    {},
    element('summary', {}, 'Fuel in the Roman period · 100 CE'),
    element(
      'p',
      {},
      'To model air pollution, researchers tried three daily amounts of dry fuel per person. They assumed 1.5, 3 or 5 kg, including firewood, wood for charcoal and agricultural waste.',
    ),
    element(
      'p',
      {},
      'These are scenarios for a region extending beyond the empire. They cannot establish how much wood people burned in Rome or across the empire.',
    ),
    link(SOCIETY.roman, 'Gilgen and colleagues · Scenarios (CSV)'),
    ' · ',
    sources(),
  );
}

// Keep each comparison and its local year when the reader changes the globe date or account.
export function societyNotes(loader: Loader, account: WorldAccount): HTMLElement | null {
  const section = element('div', { class: 'energy-source energy-society' });
  if (account === 'world' || account === 'food') {
    section.append(
      element(
        'p',
        {},
        'These comparisons have their own year controls. The globe date stays in place.',
      ),
    );
    if (account === 'world')
      section.append(
        element(
          'p',
          {},
          link(SOCIETY.accounts + '#primary', 'World shares by area · 2015–2025'),
          ' · ',
          link(SOCIETY.accounts + '#reconciliation', 'Why totals differ'),
        ),
        comparison('uses', loader),
        comparison('returns', loader),
        indicators(),
      );
    else section.append(comparison('dietary', loader), regionalFood());
  } else if (account === 'biomass') section.append(romanFuel());
  else return null;
  const view = { world: 'energy', food: 'wheat', biomass: 'profiles' }[account];
  section.append(
    element(
      'p',
      {},
      link(SOCIETY.accounts + '#' + view, 'Explore societal accounts'),
      ' · ',
      link(SOCIETY.bundle, 'Energy and society · Eight tables (ZIP)'),
    ),
  );
  return section;
}
