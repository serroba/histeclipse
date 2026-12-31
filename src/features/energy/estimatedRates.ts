import type { EnergyFile } from '../../data/energyMetabolism';
import { national, type Point } from '../../data/societyRates';
import days from './proxyDays.json';

interface ProxyDays {
  method: string;
  personDays: Record<number, number>;
}
const proxies: Record<string, ProxyDays> = days;

function basis(method: string, code: string) {
  if (method === 'fiscal') {
    return (
      'Population interpolated between World Bank midyear counts over the assumed reporting year.' +
      (code === 'AUS'
        ? ' Energy excludes overseas territories. Population can include some of them.'
        : '')
    );
  }
  if (method === 'territory')
    return 'World Bank national midyear population is a proxy. Energy and population cover different territories.';
  return (
    'Using the World Bank midyear population for the labelled year and 365.2425 days. ' +
    (code === 'MMR' ? 'The fiscal year label is ambiguous.' : 'Reporting periods differ by fuel.')
  );
}

// Only the 3D comparison gets proxies. Leave the matched denominator null.
export function globeSeries(file: EnergyFile, code: string): Point[] {
  const series = national(file, code);
  const source = proxies[code];
  if (!source) return series;
  const area = file.countries[code];
  for (const [i, row] of series.entries()) {
    const personDays = source.personDays[row.year];
    const tj = area?.tj[i];
    if (!area || row.person !== null || personDays === undefined || typeof tj !== 'number')
      continue;
    row.person = (tj * 1e12) / (personDays * 86400);
    const status = area.estimates.includes(row.year) ? 'UN energy estimate.' : 'UN balance.';
    row.proxy = [status, area.reason, basis(source.method, code)].join(' ');
  }
  return series;
}

const estimate = new Intl.NumberFormat('en', { maximumSignificantDigits: 3 });
const compact = new Intl.NumberFormat('en', { maximumSignificantDigits: 4 });
export function amount(row: Point | undefined, metric: 'person' | 'power'): string {
  const value = row?.[metric];
  if (typeof value !== 'number') return '—';
  return metric === 'person' && row?.proxy !== undefined
    ? '≈' + estimate.format(value)
    : compact.format(value);
}
