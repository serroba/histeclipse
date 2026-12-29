import type { Planet } from './planetarySystems';

/** The archive flags individual reports. A host can have disputed and undisputed companions. */
export function planetReports(planets: readonly Planet[]): { count: string; status: string } {
  const disputed = planets.filter((p) => p.disputed).length;
  const count =
    String(planets.length) +
    (disputed ? ' reported' : '') +
    (planets.length === 1 ? ' planet' : ' planets');
  if (!disputed) return { count, status: '' };
  if (disputed < planets.length) return { count, status: String(disputed) + ' disputed' };
  return { count, status: disputed === 1 ? 'Disputed' : 'All disputed' };
}
