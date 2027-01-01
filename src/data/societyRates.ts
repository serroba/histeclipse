import { energyAt, type EnergyFile } from './energyMetabolism';
import type { WorldEnergy } from './worldEnergy';
import { elementAt } from '../util/arrays';

export interface Point {
  year: number;
  power: number | null;
  person: number | null;
  proxy?: string;
  derived?: boolean;
  population: number | null;
  note: string;
  flag: string;
  breakBefore: boolean;
}
export type Metric = 'power' | 'person';

function flag(r: ReturnType<typeof energyAt>) {
  return !r
    ? 'No energy observation.'
    : [
        r.estimated === true ? 'UN estimate.' : 'UN balance.',
        r.approximate ? 'Mean year of 365.2425 days.' : '',
        r.population === null ? (r.reason ?? 'No matched population.') : '',
      ].join(' ');
}
export function national(file: EnergyFile, code: string): Point[] {
  let previous = '';
  return Array.from({ length: file.last - file.first + 1 }, (_, i) => {
    const year = file.first + i;
    const r = energyAt(file, year, code);
    const note = r?.note ?? '';
    const breakBefore = note !== previous || (code === 'FRA' && year === 2011);
    previous = note;
    return {
      year,
      power: r?.gigawatts ?? null,
      person: r?.wattsPerPerson ?? null,
      population: r?.population ?? null,
      note,
      flag: flag(r),
      breakBefore,
    };
  });
}

export function seconds(year: number): number {
  return (new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1 ? 366 : 365) * 86400;
}

export function globalSupply(
  file: WorldEnergy,
  people: number[],
): (Point & { power: number; person: number })[] {
  return file.supply.map((twh, i) => {
    const population = elementAt(people, i);
    const year = file.first + i;
    const power = (twh * 3.6e6) / seconds(year);
    return {
      year,
      power,
      person: (power * 1e9) / population,
      population,
      note: '',
      flag: 'Energy Institute · Commercial primary supply',
      breakBefore: false,
    };
  });
}

// Only a complete window with constant scope can have an anchor.
export function peak(points: Point[], metric: Metric): { year: number; count: number } | null {
  const values = points.map((p) => p[metric]);
  if (
    points.some(
      (p, i) =>
        p[metric] === null ||
        (i > 0 && (p.breakBefore || p.year !== elementAt(points, i - 1).year + 1)),
    )
  )
    return null;
  const high = Math.max(0, ...values.map((v) => v ?? 0));
  const years = points.filter((p) => p[metric] === high);
  return high === 0 ? null : { year: elementAt(years, 0).year, count: years.length };
}

export function decade(points: Point[], year: number, metric: Metric): number | null {
  const end = points.findIndex((p) => p.year === year);
  if (end < 10) return null;
  const window = points.slice(end - 10, end + 1);
  const base = elementAt(window, 0)[metric];
  const value = elementAt(window, 10)[metric];
  if (
    base === null ||
    base === 0 ||
    value === null ||
    window.some(
      (p, i) => p.year !== year - 10 + i || p[metric] === null || (i > 0 && p.breakBefore),
    )
  )
    return null;
  return 100 * (value / base - 1);
}

const succession = 'https://www.un.org/en/about-us/member-states/czechoslovakia';
export const formations = new Map([
  ['CZE', { year: 1993, url: succession }],
  ['SVK', { year: 1993, url: succession }],
  ['SSD', { year: 2011, url: 'https://www.un.org/en/about-us/member-states/south-sudan' }],
]);

// Annual mass in long tons. Apply both ends of one hypothetical net heat range.
export function coalRange(tons: number, year: number): number[] {
  return [27, 31].map((heat) => (tons * 1016.0469088 * heat * 1e6) / seconds(year));
}

export function woodEquivalent(kg: number, millions: number): { watts: number; gw: number } {
  const watts = (kg * 19e6) / 86400;
  return { watts, gw: (watts * millions) / 1000 };
}
