/**
 * The places of a region with ancient genomes near the year shown (#2210), as the people found
 * there name them, for the region's card to offer one by one.
 */

import type { PersonAt } from '../../data/genomePeople';

/** A place with ancient genomes: its name in the AADR, and their rows in the genomes file. */
export interface GenomePlace {
  readonly name: string;
  readonly rows: readonly number[];
}

/** The places the people of some rows were found at, most people first; none if unknown. */
export function placesOf(rows: readonly number[], personAt: PersonAt): readonly GenomePlace[] {
  const byName = new Map<string, number[]>();
  for (const row of rows) {
    const name = personAt(row)?.[1];
    if (name === undefined) continue;
    const found = byName.get(name);
    if (found === undefined) byName.set(name, [row]);
    else found.push(row);
  }
  return [...byName.entries()]
    .map(([name, found]) => ({ name, rows: found }))
    .sort((a, b) => b.rows.length - a.rows.length || a.name.localeCompare(b.name));
}
