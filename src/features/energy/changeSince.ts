const percent = new Intl.NumberFormat('en', {
  style: 'percent',
  signDisplay: 'exceptZero',
  maximumFractionDigits: 1,
});

/** Only compare within the same uninterrupted account. Zero has no percentage base. */
export function changeSince(value: number, base: number, start: number, year: number): string {
  if (year <= start || base === 0) return '';
  return percent.format(value / base - 1) + ' since ' + String(start);
}
