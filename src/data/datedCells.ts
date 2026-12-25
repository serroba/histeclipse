/**
 * Places counted in cells of latitude and longitude, by when they came: oil and gas wells by the
 * decade (`oilGasWells.ts`) and land cleared for mines every five years (`minedLand.ts`).
 */

/**
 * Latitude, longitude, and what has no known date; then, where some has one, the first step's
 * place in the file's list of steps, and what came in that step and each after it.
 */
export type DatedCell = readonly [number, number, number, ...number[]];

const whole = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;
const within = (value: unknown, most: number): boolean =>
  typeof value === 'number' && Math.abs(value) <= most;

/** Checked by hand: a file has over ten thousand of them, and a phone reads them too. */
export function isDatedCell(row: unknown, steps: number): row is DatedCell {
  if (!Array.isArray(row) || row.length < 3 || row.length === 4) return false;
  const [latitude, longitude, ...counts] = row as unknown[];
  return (
    within(latitude, 90) &&
    within(longitude, 180) &&
    counts.every(whole) &&
    // The steps from the first one on are all in the list.
    (counts[1] ?? 0) + counts.length - 2 <= steps
  );
}
