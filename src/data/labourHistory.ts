import { CatalogError, type Fetch } from '../util/fetchJson';
import { LABOUR } from './energyDownloads';

const tables = {
  farm: {
    first: 1925,
    last: 2012,
    header: 'year,machines_pct,people_pct,draught_animals_pct',
  },
  sample: {
    first: 1950,
    last: 2023,
    header: 'year,annual_hours_per_person,annual_billion_hours,employed_millions',
  },
};

export type LabourHistory = keyof typeof tables;
export interface HistoricalRow {
  primary: number;
  second: number;
  third: number;
}

export async function loadHistory(
  fetchFile: Fetch,
  base: string,
  name: LabourHistory,
): Promise<{ first: number; last: number; rows: HistoricalRow[] }> {
  const { first, last, header } = tables[name];
  const response = await fetchFile(base + LABOUR.examples[name]);
  if (!response.ok) throw new CatalogError('Labour history download failed');
  const [fields, ...lines] = (await response.text()).trimEnd().split(/\r?\n/);
  if (fields !== header || lines.length !== last - first + 1)
    throw new CatalogError('Unexpected labour history coverage');
  const rows = lines.map((line, i) => {
    const cells = line.split(',');
    if (
      cells.length !== 4 ||
      cells[0] !== String(first + i) ||
      cells.some((v) => !/^\d+(?:\.\d+)?$/.test(v) || !Number.isFinite(Number(v)))
    )
      throw new CatalogError('Unexpected labour history row');
    const primary = Number(cells[1]);
    const second = Number(cells[2]);
    const third = Number(cells[3]);
    // Shares are rounded independently to tenths. PWT volumes and employment to thousandths.
    const valid =
      name === 'farm'
        ? Math.abs(primary + second + third - 100) <= 0.101
        : primary > 0 &&
          primary <= 8784 &&
          third > 0 &&
          Math.abs(primary - (1000 * second) / third) < 0.08;
    if (!valid) throw new CatalogError('Inconsistent labour history units');
    return { primary, second, third };
  });
  return { first, last, rows };
}
