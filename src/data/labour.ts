import { CatalogError, type Fetch } from '../util/fetchJson';
import { LABOUR } from './energyDownloads';
import { loadHistory, type LabourHistory } from './labourHistory';
import { LABOUR_YEARS } from './worldYears';

interface WorldHours {
  weekly: number[];
  means: number[];
}

export interface LabourRecord extends WorldHours {
  history: (name: LabourHistory) => ReturnType<typeof loadHistory>;
}

const header =
  'year,weekly_hours,hours_per_employed_person,male_hours,female_hours,male_mean,female_mean';

export function parseLabour(csv: string): WorldHours {
  const [fields, ...rows] = csv.trimEnd().split(/\r?\n/);
  const { first, last } = LABOUR_YEARS;
  if (fields !== header || rows.length !== last - first + 1)
    throw new CatalogError('Unexpected working time coverage');
  const weekly: number[] = [];
  const means: number[] = [];
  rows.forEach((row, i) => {
    const cells = row.split(',');
    if (
      cells.length !== 7 ||
      cells[0] !== String(first + i) ||
      cells.some((s) => !/^\d+(?:\.\d+)?$/.test(s))
    )
      throw new CatalogError('Unexpected working time row');
    const total = Number(cells[1]);
    const mean = Number(cells[2]);
    const male = Number(cells[3]);
    const female = Number(cells[4]);
    // ILO rounds each total to 0.01 thousand hours before conversion.
    if (
      ![total, male, female].every((n) => Number.isSafeInteger(n) && n > 0) ||
      Math.abs(total - male - female) > 10 ||
      ![mean, Number(cells[5]), Number(cells[6])].every((n) => n > 0 && n <= 168)
    )
      throw new CatalogError('Inconsistent weekly hours');
    weekly.push(total);
    means.push(mean);
  });
  return { weekly, means };
}

export async function loadLabour(fetchFile: Fetch, base: string): Promise<LabourRecord> {
  const response = await fetchFile(base + LABOUR.csv);
  if (!response.ok) throw new CatalogError('World working hours download failed');
  return {
    ...parseLabour(await response.text()),
    history: (name) => loadHistory(fetchFile, base, name),
  };
}
