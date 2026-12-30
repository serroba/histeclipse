/** A country balance is optional. The overview stays available through gaps and retries (#2571). */
import * as v from 'valibot';

import { HEADER } from '../../data/header';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { gridView } from './grid';
import { flowView } from './flows';
import { stages, supplyView } from './supply';

const Balance = v.strictObject({
  schemaVersion: v.literal(1),
  ...HEADER,
  units: v.literal('TJ'),
  sdmxTest: v.boolean(),
  area: v.string(),
  first: v.pipe(v.number(), v.integer()),
  series: v.record(
    v.string(),
    v.strictObject({
      tj: v.array(v.nullable(v.pipe(v.number(), v.finite()))),
      estimates: v.array(v.number()),
      notes: v.record(v.string(), v.string()),
    }),
  ),
});

export type BalanceFile = v.InferOutput<typeof Balance>;
const groups = [
  {
    label: 'By carrier',
    rows: {
      electricity: 'Electricity',
      heat: 'Supplied heat',
      gas: 'Natural gas',
      oilProducts: 'Oil products',
      biofuelsWaste: 'Biofuels and waste',
      primaryCoalPeat: 'Coal and peat',
      coalPeatProducts: 'Coal and peat products',
      primaryOil: 'Primary oil',
    },
    note: 'Electric heating counts as electricity. Supplied heat covers heat delivered to users, such as district heating.',
  },
  {
    label: 'By sector',
    rows: {
      industry: 'Industry',
      transport: 'Transport',
      other: 'Other sectors',
      households: 'Of which households',
    },
    note: 'Sectors divide the same final energy by who uses it. Households are included in other sectors.',
  },
  {
    label: 'Electricity supply',
    rows: {
      grossElectricity: 'Gross generation',
      primaryElectricity: 'Primary electricity',
      electricityOnly: 'Electricity-only plants',
      electricityToHeat: 'Electricity into heat plants',
      electricityStatisticalDifference: 'Statistical difference',
      netElectricity: 'Net generation',
      electricityImports: 'Imports',
      electricityExports: 'Exports',
      electricityOwnUse: 'Energy sector use',
      electricityLosses: 'Network losses',
      electricity: 'Delivered to users',
      plantElectricity: 'Plant balance',
      chpElectricity: 'Of which combined plants (CHP)',
    },
    note: 'Gross generation includes use at plants. Primary electricity and plant entries describe the balance separately. Exports, own use and losses are deductions. Subtract the signed statistical difference.',
  },
  {
    label: 'Heat supply',
    rows: {
      grossHeat: 'Gross production',
      netHeat: 'Net production',
      heat: 'Delivered to users',
      plantHeat: 'Plant balance',
      heatOnly: 'Of which heat-only plants',
      chpHeat: 'Of which combined plants (CHP)',
    },
    note: 'Production includes heat supplied to industry. The final energy balance records deliveries to users.',
  },
  {
    label: 'Power sources',
    rows: {
      thermalElectricity: 'Thermal',
      nuclearElectricity: 'Nuclear',
      windElectricity: 'Wind',
      solarElectricity: 'Solar',
      hydroElectricity: 'Hydro',
      geothermalElectricity: 'Geothermal',
      oceanElectricity: 'Ocean',
    },
    note: 'Gross electricity made in the country. A shared grid cannot tell us which fuel powered a particular home.',
  },
];

const format = new Intl.NumberFormat('en', { maximumFractionDigits: 3 });
const signedTerms = new Set([
  'plantHeat',
  'chpHeat',
  'heatOnly',
  'plantElectricity',
  'chpElectricity',
  'electricityOnly',
  'electricityToHeat',
  'electricityStatisticalDifference',
]);
const signed = new Intl.NumberFormat('en', { maximumFractionDigits: 3, signDisplay: 'exceptZero' });
const DANISH_CHP_HEAT_2023 = 83_421;

function plantNotes(file: BalanceFile, year: number, rows: object): HTMLElement[] {
  if (!('chpElectricity' in rows || 'chpHeat' in rows)) return [];
  const notes = [
    element(
      'div',
      {},
      'Combined heat and power (CHP) plants make electricity and heat together. The plant balance includes CHP and counts outputs (+) and inputs (−). It can fall below the CHP entry, so it cannot give a production share.',
    ),
  ];
  const heat = file.series['chpHeat']?.tj[year - file.first];
  if (
    'chpHeat' in rows &&
    file.area === '208' &&
    year === 2023 &&
    typeof heat === 'number' &&
    heat !== DANISH_CHP_HEAT_2023
  ) {
    notes.push(
      element(
        'p',
        {},
        ...citedText(
          `The [Danish Energy Agency](danishEnergy2023) reports ${format.format(DANISH_CHP_HEAT_2023)} TJ of district heat from CHP in 2023. The ${format.format(Math.abs(heat - DANISH_CHP_HEAT_2023))} TJ gap with UNdata remains unexplained.`,
        ),
      ),
    );
  }
  return notes;
}

function comparison(
  file: BalanceFile,
  year: number,
  menu: HTMLSelectElement,
  final: number,
): HTMLElement {
  const group = menu.selectedIndex;
  if (group === groups.length) return flowView(file, year, final);
  const stage = stages.find((entry) => entry.title === menu.value);
  if (stage) return supplyView(file, year, stage);
  const section = groups[group];
  if (!section) throw new Error('Unknown balance section');
  const rows = element('tbody');
  for (const [key, name] of Object.entries(section.rows)) {
    const series = file.series[key];
    const value = series?.tj[year - file.first] ?? null;
    const estimate = series?.estimates.includes(year) === true ? ' (est.)' : '';
    const note = series?.notes[year];
    const title = element('th', { scope: 'row' }, name + estimate);
    if (note !== undefined) title.append(element('small', {}, note));
    const number = signedTerms.has(key) ? signed : format;
    rows.append(
      element(
        'tr',
        {},
        title,
        element('td', {}, value === null ? 'No figure' : number.format(value)),
      ),
    );
  }
  return element(
    'div',
    {},
    ...('grossElectricity' in section.rows ? [gridView(file, year)] : []),
    element(
      'table',
      { tabindex: '0' },
      element('caption', {}, `${section.label} · ${String(year)} · TJ`),
      rows,
    ),
    element('div', {}, section.note),
    ...plantNotes(file, year, section.rows),
    ...citedText('[UNdata energy statistics and balances](unEnergyBalances)'),
  );
}

interface Detail {
  readonly element: HTMLElement;
  show(area: string, year: number, final: number | null): void;
  hide(): void;
}

function controls() {
  const select = element(
    'select',
    { 'aria-label': 'Compare energy' },
    ...groups.map((group) => element('option', {}, group.label)),
    element('option', {}, 'Where does the energy go?'),
  );
  const toggle = element(
    'button',
    { type: 'button', 'aria-expanded': 'false' },
    'Electricity, heat and fuels',
  );
  const supply = element('optgroup', { label: 'Supply and conversion' });
  function offerStages(file: BalanceFile) {
    // Keep the same choices through gaps. Changing years must never select a different stage.
    const available = stages.filter((stage) =>
      stage.evidence.some((key) => file.series[key] !== undefined),
    );
    if (available.length > 0) {
      supply.replaceChildren(...available.map((stage) => element('option', {}, stage.title)));
      select.append(supply);
    }
  }
  return { select, toggle, supply, offerStages };
}

export function createDetail(load: (area: string) => Promise<unknown>): Detail {
  const { select, toggle, supply, offerStages } = controls();
  const retry = element('button', { type: 'button' }, 'Retry');
  const status = element('span', { role: 'status' });
  const table = element('div');
  const body = element('div', { hidden: '' }, status, retry, select, table);
  const root = element('div', { class: 'energy-detail' }, toggle, body);
  let selected: { area: string; year: number; final: number | null } | undefined;
  let data: BalanceFile | undefined;
  let loading = false;

  function render(): void {
    if (!selected || body.hidden === true || !data) return;
    const { year, final } = selected;
    const available = final !== null && data.series['final']?.tj[year - data.first] === final;
    select.hidden = !available;
    status.textContent = available ? '' : `No matching balance for ${String(year)}.`;
    table.replaceChildren(...(available ? [comparison(data, year, select, final)] : []));
  }

  async function request(): Promise<void> {
    const place = selected;
    if (!place || loading) return;
    loading = true;
    retry.hidden = true;
    select.hidden = true;
    status.textContent = 'Loading balance…';
    try {
      const file = v.parse(Balance, await load(place.area));
      if (selected !== place) return;
      if (file.area !== place.area) throw new Error('Wrong reporting area');
      data = file;
      offerStages(file);
      render();
    } catch {
      if (selected !== place) return;
      status.textContent = 'Could not load this balance. ';
      retry.hidden = false;
    } finally {
      if (selected === place) loading = false;
    }
  }
  select.addEventListener('change', render);
  retry.addEventListener('click', () => {
    void request();
  });
  toggle.addEventListener('click', () => {
    body.hidden = body.hidden !== true;
    toggle.setAttribute('aria-expanded', String(!body.hidden));
    if (body.hidden) return;
    if (data) render();
    else void request();
  });
  function hide(): void {
    selected = undefined;
    loading = false;
    data = undefined;
    if (select.selectedIndex > groups.length) select.selectedIndex = 0;
    supply.remove();
    body.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    table.replaceChildren();
  }
  return {
    element: root,
    show(area, year, final) {
      if (area !== selected?.area) {
        hide();
        selected = { area, year, final };
      } else if (selected.year !== year) {
        selected.year = year;
        selected.final = final;
        render();
      }
    },
    hide,
  };
}
