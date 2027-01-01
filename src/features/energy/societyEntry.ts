import { industryYears, inSpan, nationalYears, stops } from '../../data/societyPlaces';
import type { ViewState } from '../../state/viewState';
import { WORLD_YEARS } from '../../data/worldYears';
import { astronomicalYear, formatYear } from '../../time/year';

export const date = (year: number): string =>
  year < 1000 ? formatYear(astronomicalYear(year)) : String(year);

// The wording and the destination must agree before the reader leaves the map.
export function destination(
  current: number,
  from: ViewState['energyView'],
): {
  year: number;
  planet: boolean;
  accounts: boolean;
  stop: (typeof stops)[number] | undefined;
  label: string;
} {
  const year = Math.min(current, WORLD_YEARS.last);
  const planet = (from === 'world' && inSpan(year, WORLD_YEARS)) || year === WORLD_YEARS.last;
  const modern = !planet && inSpan(year, nationalYears);
  const accounts = !planet && year >= 1970 && year < 1990;
  const anchor = planet ? 2025 : historicalAnchor(year);
  const stop = stops.find((s) => s.year === anchor);
  if (modern) {
    const label =
      from === 'countries' ? 'Compare on the 3D globe' : 'Final energy · ' + date(year) + ' · 3D';
    return { year, planet, accounts, stop: undefined, label };
  }
  const subject = planet
    ? 'World primary energy'
    : accounts
      ? 'US and Swedish accounts'
      : (stop?.name ?? 'Historical evidence');
  const label = (year !== current ? 'Go to ' : '') + subject + ' · ' + date(year) + ' · 3D';
  return {
    year,
    planet,
    accounts,
    stop,
    label,
  };
}

function historicalAnchor(year: number) {
  if (!inSpan(year, industryYears)) return year;
  return year > 1914 ? 1915 : 1850;
}
