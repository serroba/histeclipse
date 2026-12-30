import { energyAt, type EnergyFile } from '../../data/energyMetabolism';
import type { CountryShape } from '../../data/nationalCarbon';
import type { EnergyMeasure } from '../../state/slices/energy';
import { elementAt } from '../../util/arrays';
import type { PaintedCountry } from '../../globe/countryLayer';

const RAMP = ['#443477', '#365c9d', '#2286a2', '#23b49a', '#99d76a', '#ffe779'];
export const MISSING = '#5a606a';
const BREAKS = {
  person: [0, 500, 1000, 2000, 4000, 8000],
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
  const n = value(energyAt(file, year, code), measure);
  if (n === null) return 'No figure';
  return amount.format(n) + (measure === 'total' ? ' TJ' : ' W/person');
}

export function coverage(file: EnergyFile, year: number): string {
  const row = energyAt(file, year);
  if (typeof row?.population !== 'number') return 'Outside the record';
  const reporting = Object.values(file.countries).filter(
    (c) => typeof c.tj[year - file.first] === 'number',
  ).length;
  const share = (100 * row.population) / elementAt(file.worldPopulation, year - file.first);
  return `${String(row.count)} of ${String(reporting)} areas · ${share.toFixed(2)}% of world population`;
}
