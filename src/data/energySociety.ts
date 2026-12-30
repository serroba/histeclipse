import { SOCIETY } from './energyDownloads';
import { CatalogError, type Fetch } from '../util/fetchJson';

const groups: Record<string, string> = {
  residential_thermal: 'Households',
  services_thermal: 'Services',
  industry: 'Industry',
  agriculture_forestry_fishing: 'Farms, forestry and fishing',
};
const series = {
  dietary: {
    first: 2000,
    last: 2024,
    header:
      'year,pou_supply_kcal_person_day,supply_flag,minimum_kcal_person_day,average_kcal_person_day,minimum_flag,average_flag',
  },
  returns: {
    first: 1971,
    last: 2020,
    header:
      'year,indirect_basis,gross_final_eroi,gross_final_direct_only_eroi,illustrative_direct_per_100,illustrative_indirect_per_100,illustrative_retained_per_100',
  },
  uses: {
    first: 2000,
    last: 2021,
    header:
      'year,scope,row,end_use,service,final_ktoe,useful_ktoe,final_minus_useful_ktoe,useful_per_final',
  },
};

export type Comparison = keyof typeof series;
interface Observation {
  value: number;
  detail: string;
}
export interface ComparisonSeries {
  label: string;
  points: Observation[];
}

function amount(value: string | undefined) {
  if (value === undefined || !/^-?\d+(?:\.\d+)?$/.test(value) || !Number.isFinite(Number(value)))
    throw new CatalogError('Invalid amount');
  return Number(value);
}
const number = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });
const format = (n: number) => number.format(n);

function dietary(c: string[]) {
  const value = amount(c[1]);
  const min = amount(c[3]);
  const mean = amount(c[4]);
  if (c[2] !== 'E' || c[5] !== 'E' || c[6] !== 'E' || min <= 0 || mean < min || value <= 0)
    throw new CatalogError('Invalid dietary requirement');
  return {
    value,
    detail:
      'Estimated needs · ' +
      format(mean) +
      ' average · ' +
      format(min) +
      ' minimum. All figures in kcal per person per day.',
  };
}

function returns(c: string[], year: number) {
  const value = amount(c[2]);
  const direct = amount(c[3]);
  const retained = amount(c[6]);
  const modelled = year < 1995 || year > 2015;
  if (
    c[1] !== (modelled ? 'extrapolated' : 'annual') ||
    value <= 0 ||
    direct < value ||
    Math.abs(100 - 100 / value - retained) > 0.00001 ||
    Math.abs(100 / direct - amount(c[4])) > 0.00001 ||
    Math.abs(amount(c[4]) + amount(c[5]) + retained - 100) > 0.00001
  )
    throw new CatalogError('Invalid investment boundary');
  return {
    value,
    detail:
      'Direct costs alone give ' +
      direct.toFixed(2) +
      '×. With indirect costs, a source at this return would retain ' +
      retained.toFixed(2) +
      ' of 100 units. Indirect costs ' +
      (modelled ? 'use the 1995–2015 mean.' : 'are estimated for this year.'),
  };
}

function use(c: string[]) {
  const input = amount(c[5]);
  const output = amount(c[6]);
  const value = amount(c[8]) * 100;
  if (
    input <= 0 ||
    output <= 0 ||
    Math.abs(input - output - amount(c[7])) > 0.00001 ||
    Math.abs((100 * output) / input - value) > 0.00001
  )
    throw new CatalogError('Invalid conversion ratio');
  return {
    value,
    detail:
      format(input) +
      ' final → ' +
      format(output) +
      ' useful, in thousands of tonnes of oil equivalent.',
  };
}

function useLabel(c: string[]) {
  const name = c[3]?.trim() ?? '';
  const group = groups[c[1] ?? ''];
  if (group === undefined || name === '' || (c[4] ?? '').trim() === '' || amount(c[2]) <= 0)
    throw new CatalogError('Invalid end use');
  return group + ' · ' + name;
}

// These pinned CSVs have fixed fields and no quoted separators. Validate every year per end use.
export async function loadComparison(
  fetchFile: Fetch,
  base: string,
  key: Comparison,
): Promise<{ first: number; last: number; choices: ComparisonSeries[] }> {
  const { first, last, header } = series[key];
  const response = await fetchFile(base + SOCIETY[key]);
  if (!response.ok) throw new CatalogError('Comparison download failed');
  const [columns, ...lines] = (await response.text()).trimEnd().split(/\r?\n/);
  const size = key === 'uses' ? 24 : 1;
  if (columns !== header || lines.length !== (last - first + 1) * size)
    throw new CatalogError('Unexpected comparison coverage');
  const byLabel = new Map<string, ComparisonSeries>();
  for (const line of lines) {
    const c = line.split(',');
    if (c.length !== header.split(',').length)
      throw new CatalogError('Unexpected comparison columns');
    const label = key === 'uses' ? useLabel(c) : '';
    const record = byLabel.get(label) ?? { label, points: [] as Observation[] };
    const year = first + record.points.length;
    if (c[0] !== String(year) || year > last) throw new CatalogError('Unexpected comparison year');
    record.points.push(key === 'uses' ? use(c) : key === 'returns' ? returns(c, year) : dietary(c));
    byLabel.set(label, record);
  }
  if (byLabel.size !== size) throw new CatalogError('Unexpected comparison groups');
  return { first, last, choices: [...byLabel.values()] };
}
