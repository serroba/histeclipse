import { energyAt, type EnergyFile } from '../../data/energyMetabolism';
import type { CountryShape } from '../../data/nationalCarbon';
import type { EnergyMeasure } from '../../state/slices/energy';
import { elementAt } from '../../util/arrays';
import type { PaintedCountry } from '../../globe/countryLayer';

const RAMP = ['#443477', '#365c9d', '#2286a2', '#23b49a', '#99d76a', '#ffe779'];
export const MISSING = '#5a606a';
const BREAKS = {
  person: [0, 500, 1000, 2000, 4000, 8000],
  power: [0, 1, 5, 20, 100, 500],
  total: [0, 10000, 100000, 500000, 2000000, 10000000],
};
const compact = new Intl.NumberFormat('en', { notation: 'compact' });
const amount = new Intl.NumberFormat('en', { maximumSignificantDigits: 4 });

export function steps(measure: EnergyMeasure): { from: number; label: string; colour: string }[] {
  return BREAKS[measure].map((from, i) => ({
    from,
    label: compact.format(from),
    colour: RAMP[i] ?? MISSING,
  }));
}

function value(reading: ReturnType<typeof energyAt>, measure: EnergyMeasure) {
  if (measure === 'power') return reading?.gigawatts ?? null;
  return (measure === 'person' ? reading?.wattsPerPerson : reading?.tj) ?? null;
}

export function paint(
  file: EnergyFile,
  shapes: readonly CountryShape[],
  year: number,
  measure: EnergyMeasure,
  selected: string | null,
): PaintedCountry[] | null {
  if (year < file.first || year > file.last) return null;
  const scale = steps(measure);
  return shapes.map((shape) => {
    const n = value(energyAt(file, year, shape.code), measure);
    const colour =
      n === null ? MISSING : (scale.findLast((step) => n >= step.from)?.colour ?? MISSING);
    return { shape, colour, selected: shape.code === selected };
  });
}

export function formatted(
  file: EnergyFile,
  year: number,
  measure: EnergyMeasure,
  code?: string,
): string {
  const row = energyAt(file, year, code);
  const n = value(row, measure);
  if (n === null) return 'No figure';
  if (measure === 'power')
    return (row?.approximate === true ? '≈ ' : '') + amount.format(n) + ' GW';
  return amount.format(n) + (measure === 'total' ? ' TJ' : ' W/person');
}

export function coverage(file: EnergyFile, year: number): string {
  const row = energyAt(file, year);
  if (typeof row?.population !== 'number') return 'Outside the record';
  const reporting = Object.values(file.countries).filter(
    (c) => typeof c.tj[year - file.first] === 'number',
  ).length;
  const share = (100 * row.population) / elementAt(file.worldPopulation, year - file.first);
  const count =
    row.count === reporting ? String(reporting) : `${String(row.count)} of ${String(reporting)}`;
  return `${count} areas · ${share.toFixed(2)}% of world population`;
}

/** Compare the same areas across the whole record. Even a complete series can
 * change scope, as Indonesia did when Timor-Leste began reporting separately. */
export function fixedGroup(file: EnergyFile): EnergyFile | null {
  const rows = Object.entries(file.countries).flatMap(([code, row]) => {
    const { tj, population, notes } = row;
    if (
      Object.keys(notes).length > 0 ||
      !tj.every((n) => n !== null) ||
      !population.every((n) => n !== null)
    )
      return [];
    return [{ code, row, tj, population }];
  });
  if (rows.length === 0) return null;
  const sum = (key: 'tj' | 'population') =>
    file.covered[key].map((_, i) => rows.reduce((n, row) => n + elementAt(row[key], i), 0));
  return {
    ...file,
    countries: Object.fromEntries(rows.map(({ code, row }) => [code, row])),
    covered: {
      tj: sum('tj'),
      population: sum('population'),
      count: file.covered.count.map(() => rows.length),
    },
  };
}
