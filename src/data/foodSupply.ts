import { CatalogError, type Fetch } from '../util/fetchJson';
import { FOOD } from './energyDownloads';
import { FOOD_YEARS } from './worldYears';

export const LEGACY = { first: FOOD_YEARS.first, last: 2013 };
export const CURRENT = { first: 2010, last: FOOD_YEARS.last };

export interface FoodRecord {
  legacy: number[];
  current: number[];
}

const header =
  'year,legacy_kcal_per_person_day,legacy_flag,current_kcal_per_person_day,current_flag,current_minus_legacy';

function estimate(value: string, flag: string, covered: boolean, output: number[]) {
  if (!covered && !value && !flag) return;
  // The reviewed plot covers 2,000–3,100 kcal. Revisit its scale for future editions.
  if (
    !covered ||
    flag !== 'E' ||
    !/^\d{4}\.\d{2}$/.test(value) ||
    Number(value) < 2000 ||
    Number(value) > 3100
  )
    throw new CatalogError('Unexpected FAO food estimate or flag');
  output.push(Number(value));
}

/** Keep the two methods separate, including both values in every shared year. */
export function parseFood(csv: string): FoodRecord {
  const [fields, ...rows] = csv.trimEnd().split(/\r?\n/);
  const { first, last } = FOOD_YEARS;
  if (fields !== header || rows.length !== last - first + 1)
    throw new CatalogError('Unexpected world food coverage');
  const legacy: number[] = [],
    current: number[] = [];
  rows.forEach((row, i) => {
    const year = first + i;
    const cells = row.split(',');
    const [date, old, oldFlag, recent, recentFlag, difference] = cells;
    if (
      cells.length !== 6 ||
      date !== String(year) ||
      old === undefined ||
      oldFlag === undefined ||
      recent === undefined ||
      recentFlag === undefined
    )
      throw new CatalogError('Unexpected food year or fields');
    estimate(old, oldFlag, year <= LEGACY.last, legacy);
    estimate(recent, recentFlag, year >= CURRENT.first, current);
    if (difference !== (old && recent ? (Number(recent) - Number(old)).toFixed(2) : ''))
      throw new CatalogError('Unexpected difference between food editions');
  });
  return { legacy, current };
}

export async function loadFood(fetchFile: Fetch, base: string): Promise<FoodRecord> {
  const response = await fetchFile(base + FOOD.csv);
  if (!response.ok) throw new CatalogError('World food download failed');
  return parseFood(await response.text());
}
