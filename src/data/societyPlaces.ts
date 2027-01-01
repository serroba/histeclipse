// Approximate locators for the named regions, never extents or measurements.
function place(latitude: number, longitude: number) {
  return { latitude, longitude };
}
export const england = place(52.4, -1.8),
  sweden = place(59.3, 18);
export function hasHistoricalAccount(year: number): boolean {
  return (
    (year >= 1800 && year <= 1989) ||
    (year >= 31 && year <= 38) ||
    (year >= 600 && year <= 900) ||
    (year >= 100 && year <= 200) ||
    [-60, -1, 2, 1700, 1750].includes(year)
  );
}
export const periods = new Map([
  [31, 38],
  [101, 200],
  [600, 850],
  [850, 900],
]);
export const stops = [
  { name: 'England and Wales · Sweden', year: 1850, point: place(54, 10), distance: 1.94 },
  { name: 'Countries · Final energy', year: 2024, point: place(55, 55), distance: 4.1 },
  { name: 'World · Primary supply', year: 2025, point: place(63, 20), distance: 4.8 },
  { name: 'Western Han · Juyan grain', year: -1, point: place(42, 101.2) },
  { name: 'Western Han · Jincheng', year: -60, point: place(36, 104) },
  { name: 'Western Han · Register', year: 2, point: place(34.3, 108.9) },
  { name: 'Eastern Han · Nanyang', year: 31, point: place(33, 112.5) },
  { name: 'Rome · Fuel scenarios', year: 100, point: place(41.9, 12.5), distance: 3.35 },
  { name: 'Sagalassos · Urban fuel', year: 101, point: place(37.68, 30.52) },
  ...[105, 125, 144, 145, 146].map((year) => ({
    name: 'Eastern Han · Register',
    year,
    point: place(34.7, 112.5),
  })),
  { name: 'Eastern Han · Ao granary', year: 113, point: place(35, 113.5) },
  { name: 'Eastern Han · Rinan plan', year: 138, point: place(16, 107) },
  { name: 'Tikal · Wood balance', year: 600, point: place(17.2, -89.6) },
  { name: 'Tikal · Palace Reservoir', year: 850, point: place(17.2, -89.6) },
  ...[1700, 1750, 1800, 1864, 1865].map((year) => ({
    name: 'British coal ports',
    year,
    point: place(53.3, -1),
    distance: 1.52,
  })),
  { name: 'Sweden · Reconstructed inputs', year: 1915, point: sweden },
  { name: 'UK · Retained coal', year: 1900, point: place(54, -3) },
  { name: 'US · Primary energy', year: 1949, point: place(39, -98) },
  { name: 'Sweden · Energy balances', year: 1970, point: sweden },
];

export const industryYears = { first: 1800, last: 1969 };
export const nationalYears = { first: 1990, last: 2024 };
export const accountYears = { first: 1949, last: 2025 };

export function inSpan(year: number, span: { first: number; last: number }): boolean {
  return year >= span.first && year <= span.last;
}

export function societySpan(year: number): { first: number; last: number } {
  if (year >= 1700 && year < 1800) return { first: 1700, last: 1800 };
  if (inSpan(year, industryYears)) return industryYears;
  if (year >= 1970 && year < 1990) return accountYears;
  if (year >= 1990) return nationalYears;
  if (year >= 600 && year <= 900) return { first: 600, last: 900 };
  return { first: Math.min(-60, year), last: Math.max(200, year) };
}

export const evidenceYears = [...new Set(stops.map((s) => s.year).filter((y) => y <= 1800))].sort(
  (a, b) => a - b,
);
