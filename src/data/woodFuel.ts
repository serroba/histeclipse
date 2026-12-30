/** The viewer reads the same two estimate columns readers can download. */
import { CatalogError, type Fetch } from '../util/fetchJson';
import { WOOD } from './energyDownloads';
import { WOOD_YEARS } from './worldYears';

export interface WoodRecord {
  removals: number[];
  charcoal: number[];
}

const header =
  'year,wood_fuel_removals_m3,fuel_flag,fuel_note,wood_charcoal_production_t,charcoal_flag,charcoal_note';
const rowPattern = /^(\d{4}),(\d+)\.000000,E,,(\d+)\.000000,E,$/;

export function parseWood(csv: string): WoodRecord {
  const [fields, ...rows] = csv.trimEnd().split(/\r?\n/);
  const { first, last } = WOOD_YEARS;
  if (fields !== header || rows.length !== last - first + 1)
    throw new CatalogError('Unexpected world wood fuel coverage');
  const removals: number[] = [],
    charcoal: number[] = [];
  rows.forEach((row, i) => {
    const match = rowPattern.exec(row);
    if (!match || Number(match[1]) !== first + i)
      throw new CatalogError('Unexpected wood fuel year, estimate or note');
    const wood = Number(match[2]),
      charcoalTonnes = Number(match[3]);
    if (
      !Number.isSafeInteger(wood) ||
      !Number.isSafeInteger(charcoalTonnes) ||
      wood < 1 ||
      charcoalTonnes < 1
    )
      throw new CatalogError('Check the world forestry estimates');
    removals.push(wood);
    charcoal.push(charcoalTonnes);
  });
  return { removals, charcoal };
}

export async function loadWood(fetchFile: Fetch, base: string): Promise<WoodRecord> {
  const response = await fetchFile(base + WOOD.csv);
  if (!response.ok) throw new CatalogError('World wood fuel download failed');
  return parseWood(await response.text());
}
