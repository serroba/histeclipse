/** This year, up to which the latest borders of states carry on. */
export const PRESENT_YEAR = new Date().getUTCFullYear();

/**
 * The last year the years' bar reaches (#2179): 2100, as far as the emissions scenarios are
 * given. Past this year the bar shows paths, not a record.
 */
export const LAST_YEAR = Math.max(2100, PRESENT_YEAR);

/** Whether a year lies past today, where nothing is measured and the years follow a path. */
export function isAhead(year: number, present = PRESENT_YEAR): boolean {
  return year > present;
}

/**
 * Whether the emissions paths cover a year (#2061): past today, to the last year they are given.
 * The clock itself runs on, for eclipses, and there no path has anything to say.
 */
export function onPaths(year: number, present = PRESENT_YEAR): boolean {
  return isAhead(year, present) && year <= LAST_YEAR;
}
