/** Independent UN balance equations. A fuel entering conversion cannot be counted again at delivery. */
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { elementAt } from '../../util/arrays';
import type { BalanceFile } from './detail';
import { sankey, type Ribbon } from './flows';

type Role = 'input' | 'output' | 'deduction' | 'fuel' | 'signed' | 'adjustment';
interface Stage {
  title: string;
  /** At least one of these series must exist to offer the stage. */
  evidence: string[];
  /** A diagram must have independent totals or outputs for the selected year. */
  required: string[];
  note: string;
  terms: [key: string, role: Role, label: string, full?: string][];
}

export const stages: Stage[] = [
  {
    title: 'Supply and trade',
    evidence: ['supply'],
    required: ['supply'],
    note: 'Domestic production and imports supply the reporting area. International shipping and aviation fuel leave the national account. Drawing down stocks adds supply.',
    terms: [
      ['primaryProduction', 'input', 'Primary', 'Primary production'],
      ['imports', 'input', 'Imports'],
      ['exports', 'deduction', 'Exports'],
      ['marineBunkers', 'deduction', 'Shipping', 'International shipping'],
      ['aviationBunkers', 'deduction', 'Aviation', 'International aviation'],
      ['stockChanges', 'signed', 'Stocks', 'Stock changes'],
      ['supply', 'output', 'Supply', 'Domestic supply'],
    ],
  },
  {
    title: 'Conversion and losses',
    evidence: ['transformation', 'ownUse', 'losses', 'consumption'],
    required: ['supply', 'consumption'],
    note: 'Conversion is the net change across all transformations. The statistical adjustment subtracts the reported difference. Consumption still includes non-energy uses.',
    terms: [
      ['supply', 'input', 'Supply', 'Domestic supply'],
      ['transfers', 'signed', 'Transfers'],
      ['statisticalDifference', 'adjustment', 'Stat. adj.', 'Statistical adjustment'],
      ['transformation', 'signed', 'Convert', 'Net conversion'],
      ['ownUse', 'deduction', 'Own use', 'Energy sector use'],
      ['losses', 'deduction', 'Losses', 'Losses across all carriers'],
      ['consumption', 'output', 'Total use', 'Consumption'],
    ],
  },
  {
    title: 'Final and non-energy use',
    evidence: ['consumption'],
    required: ['consumption', 'final', 'nonEnergyUse'],
    note: 'Remove non-energy uses such as chemical feedstocks. The remaining final energy is the total split by carrier and sector in “Where does the energy go?”',
    terms: [
      ['consumption', 'input', 'Total use', 'Consumption'],
      ['nonEnergyUse', 'output', 'Other use', 'Non-energy use'],
      ['final', 'output', 'Final use', 'Final energy'],
    ],
  },
  {
    title: 'Combined heat and power',
    evidence: ['chpBalance'],
    required: ['chpBalance', 'chpElectricity', 'chpHeat'],
    note: 'Combined heat and power plants can supply both electricity and heat. The plant balance gives the net change in conversion. A missing fuel figure does not mean zero.',
    terms: [
      ['chpPrimaryCoalPeat', 'fuel', 'Coal', 'Primary coal and peat'],
      ['chpCoalPeatProducts', 'fuel', 'Coal prod.', 'Coal and peat products'],
      ['chpPrimaryOil', 'fuel', 'Oil', 'Primary oil'],
      ['chpOilProducts', 'fuel', 'Oil prod.', 'Oil products'],
      ['chpGas', 'fuel', 'Gas'],
      ['chpBiofuelsWaste', 'fuel', 'Bio+waste', 'Biofuels and waste'],
      ['chpNuclear', 'fuel', 'Nuclear'],
      ['chpElectricity', 'output', 'Electricity'],
      ['chpHeat', 'output', 'Heat'],
      ['chpBalance', 'deduction', 'Balance', 'Net plant balance'],
    ],
  },
  {
    title: 'Heat balance',
    evidence: [
      'heat',
      'primaryHeat',
      'heatOnly',
      'heatImports',
      'heatExports',
      'heatOwnUse',
      'heatLosses',
      'heatStatisticalDifference',
    ],
    required: ['heat'],
    note: 'Net plant heat combines all electricity, heat and joint plants. It goes to the right when plants take in more heat than they supply. See “Heat supply” for separate plant figures. The statistical adjustment subtracts the reported difference.',
    terms: [
      ['primaryHeat', 'input', 'Primary', 'Primary heat'],
      ['plantHeat', 'signed', 'Plants', 'Net plant heat'],
      ['heatImports', 'input', 'Imports'],
      ['heatExports', 'deduction', 'Exports'],
      ['heatStatisticalDifference', 'adjustment', 'Stat. adj.', 'Statistical adjustment'],
      ['heatOwnUse', 'deduction', 'Own use', 'Energy sector use'],
      ['heatLosses', 'deduction', 'Losses', 'Heat losses'],
      ['heat', 'output', 'Delivered', 'Delivered heat'],
    ],
  },
  {
    title: 'Electricity balance',
    evidence: [
      'primaryElectricity',
      'electricityOnly',
      'electricityStatisticalDifference',
      'electricityToHeat',
    ],
    required: ['electricity'],
    note: 'This account starts with primary electricity, such as wind and hydro, and the net plant balance. The latter already includes electricity used by heat plants. “Electricity supply” compares gross generation with deliveries separately.',
    terms: [
      ['primaryElectricity', 'input', 'Primary', 'Primary electricity'],
      ['plantElectricity', 'signed', 'Plants', 'Net plant electricity'],
      ['electricityImports', 'input', 'Imports'],
      ['electricityExports', 'deduction', 'Exports'],
      ['electricityStatisticalDifference', 'adjustment', 'Stat. adj.', 'Statistical adjustment'],
      ['electricityOwnUse', 'deduction', 'Own use', 'Energy sector use'],
      ['electricityLosses', 'deduction', 'Losses', 'Network losses'],
      ['electricity', 'output', 'Delivered', 'Delivered electricity'],
    ],
  },
];

const palette = [
  '#81d9ef',
  '#beabfa',
  '#ebb855',
  '#f9ad6e',
  '#809ce0',
  '#66c9ac',
  '#ebb855',
  '#81d9ef',
  '#809ce0',
  '#dc99bb',
];
const signed = new Intl.NumberFormat('en', { maximumFractionDigits: 3, signDisplay: 'exceptZero' });

function account(file: BalanceFile, stage: Stage, index: number) {
  const flags = { supported: true, missing: false };
  const left: Ribbon[] = [];
  const right: Ribbon[] = [];
  const rows = stage.terms.map(([key, role, label, full], position) => {
    const value = file.series[key]?.tj[index];
    const name = full ?? label;
    if (typeof value !== 'number') {
      flags.missing = true;
      if (stage.required.includes(key)) flags.supported = false;
      return { key, name, tj: null };
    }
    // Orient the published signs around this stage. A positive final total leaves
    // the account. Negative fuels entering a joint plant appear on its input side.
    const tj = role === 'fuel' || role === 'output' || role === 'adjustment' ? -value : value;
    if ((role === 'input' || role === 'fuel') && tj < 0) flags.supported = false;
    if ((role === 'output' || role === 'deduction') && tj > 0) flags.supported = false;
    const side = tj > 0 ? left : right;
    side.push({ label, tj: Math.abs(tj), colour: elementAt(palette, position) });
    return { key, name, tj };
  });
  const sum = (side: Ribbon[]) => side.reduce((n, row) => n + row.tj, 0);
  const input = sum(left);
  const output = sum(right);
  const total = Math.max(input, output);
  // Each observed number is rounded to 0.001 TJ. Keep the balancing item separate.
  const delta = Math.round((output - input) * 1000);
  const gap = Math.abs(delta) * 2 > left.length + right.length ? delta / 1000 : 0;
  // Missing trade, fuels or transfers are common. Draw only the observed ribbons,
  // and only when they already reconcile. Do not invent a balancing flow.
  const { supported, missing } = flags;
  const complete = supported && (!missing || gap === 0);
  if (gap !== 0) {
    const side = gap > 0 ? left : right;
    side.push({ label: 'Gap', tj: Math.abs(gap), colour: '#828da3' });
  }
  return { rows, left, right, total, input, gap, complete, missing };
}

export function supplyView(file: BalanceFile, year: number, stage: Stage): HTMLElement {
  const { rows, left, right, total, input, gap, complete, missing } = account(
    file,
    stage,
    year - file.first,
  );
  const view = element('div');
  const tbody = element('tbody');
  function add(name: string, tj: number | null, note?: string) {
    const cell = element('th', { scope: 'row' }, name);
    if (note !== undefined) cell.append(element('small', {}, note));
    tbody.append(
      element('tr', {}, cell, element('td', {}, tj === null ? 'No figure' : signed.format(tj))),
    );
  }
  for (const row of rows) {
    const series = file.series[row.key];
    const estimate = series?.estimates.includes(year) === true ? ' (est.)' : '';
    add(row.name + estimate, row.tj, series?.notes[year]);
  }
  if (!complete) {
    view.append(
      'Missing figures or incompatible signs prevent a diagram for this year. The table keeps the reported values.',
    );
  } else if (total === 0) {
    view.append('All available figures are zero.');
  } else {
    let peak = total;
    const years = Math.max(...Object.values(file.series).map((s) => s.tj.length));
    for (let i = 0; i < years; i++) {
      const other = account(file, stage, i);
      if (other.complete) peak = Math.max(peak, other.total);
    }
    if (stage.terms.some(([, role]) => role === 'fuel')) {
      view.append(
        element('strong', {}, 'Sum of available fuel inputs · ' + signed.format(input) + ' TJ'),
      );
    }
    view.append(sankey(left, right, total, peak, stage.title));
    if (missing)
      view.append(
        'Only reported flows are drawn. They agree within rounding. A missing entry can still hide offsetting flows.',
      );
    if (gap !== 0) {
      add('Unexplained gap', gap);
      view.append('Grey fills the unexplained gap between the two sides. Its cause is unknown.');
    }
  }
  view.append(
    element(
      'div',
      {},
      'Additions (+) enter from the left. Deductions (−) leave on the right. Widths keep one scale per stage across years.',
    ),
    element(
      'table',
      { tabindex: '0' },
      element('caption', {}, stage.title + ' · ' + String(year) + ' · TJ'),
      tbody,
    ),
    element('div', {}, stage.note),
    ...citedText('[UNdata energy statistics and balances](unEnergyBalances)'),
  );
  return view;
}
