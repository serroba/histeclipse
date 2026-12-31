import { seconds, type Point } from '../../data/societyRates';
import balances from './earlyEurope.json';

const rows: Record<string, { year: number; tj: number; residents: number }[]> = balances;

export function hasEarlier(code: string, year: number): boolean {
  return rows[code]?.some((row) => row.year === year) ?? false;
}

export const eurostat =
  'https://ec.europa.eu/eurostat/databrowser/view/nrg_bal_s/default/table?lang=en';

// Only fill empty slots on the globe. Preserve the first UN observation
// and prevent a decade comparison across the switch in balance providers.
export function earlierRates(series: Point[], code: string): Point[] {
  const extra = rows[code];
  if (!extra) return series;
  return series.map((point) => {
    const row = extra.find((r) => r.year === point.year);
    if (!row || point.power !== null) {
      return extra.some((r) => r.year === point.year - 1) ? { ...point, breakBefore: true } : point;
    }
    const power = (row.tj * 1000) / seconds(row.year);
    return {
      ...point,
      power,
      person: (power * 1e9) / row.residents,
      proxy: 'Eurostat final use with UN WPP 2024 midyear population estimates.',
      flag: 'Eurostat final use.',
      note: 'Retrospective territorial estimate. The area may predate the current state. The UN series starts later and can differ in scope.',
    };
  });
}
