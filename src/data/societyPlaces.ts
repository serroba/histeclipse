// Approximate locators for the named regions, never extents or measurements.
function place(latitude: number, longitude: number) {
  return { latitude, longitude };
}
export const england = place(52.4, -1.8),
  sweden = place(59.3, 18);
export function hasHistoricalAccount(year: number): boolean {
  return (
    (year >= 1800 && year <= 1914) ||
    (year >= 31 && year <= 38) ||
    (year >= 600 && year <= 850) ||
    [-60, 100, 113, 138, 1920, 1930, 1940, 1945, 1949, 1950, 1960, 1970, 1980, 1989].includes(year)
  );
}
export const stops = [
  { name: 'England and Wales · Sweden', year: 1850, point: place(54, 10), distance: 1.94 },
  { name: 'Countries · Final energy', year: 2024, point: place(55, 55), distance: 4.1 },
  { name: 'World · Primary supply', year: 2025, point: place(63, 20), distance: 4.8 },
  { name: 'Western Han · Jincheng', year: -60, point: place(36, 104) },
  { name: 'Eastern Han · Nanyang', year: 31, point: place(33, 112.5) },
  { name: 'Rome · Fuel scenarios', year: 100, point: place(41.9, 12.5) },
  { name: 'Eastern Han · Ao granary', year: 113, point: place(35, 113.5) },
  { name: 'Eastern Han · Rinan plan', year: 138, point: place(16, 107) },
  { name: 'Tikal · Wood balance', year: 600, point: place(17.2, -89.6) },
  { name: 'UK · Retained coal', year: 1900, point: place(54, -3) },
  { name: 'US · Primary energy', year: 1949, point: place(39, -98) },
  { name: 'Sweden · Energy balances', year: 1970, point: sweden },
];
