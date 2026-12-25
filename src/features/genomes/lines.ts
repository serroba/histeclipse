/**
 * Maternal and paternal lines (mitochondrial and Y haplogroups) that people share (#2213): which
 * a place's people have, and who else near the same time has one. Only broad lines are compared,
 * and only where the source's name for one is clear: a rough or doubtful name would find people
 * who share nothing. Sharing one makes nobody close family. Pure.
 */

import type { AncientGenomes } from '../../data/ancientGenomes';
import type { Person, PersonAt } from '../../data/genomePeople';
import { elementAt } from '../../util/arrays';

export type LineKind = 'maternal' | 'paternal';

export interface Line {
  readonly kind: LineKind;
  /** Its broad name, such as "U5a". */
  readonly name: string;
}

/**
 * The broad line of a haplogroup, "U5a" of "U5a1a1"; null where its name is too rough to compare
 * ("H", "CT"), doubtful ("H1 ?", "H1 or H1au1b"), a group of several ("U2'3"), or no line at all.
 */
export function broadLine(haplogroup: string | null): string | null {
  if (haplogroup === null || /\?| or |^[A-Z]+\d+'/.test(haplogroup)) return null;
  return /^(?:HV|[A-Z])\d{1,2}[a-z]?(?=$|[^A-Z])/.exec(haplogroup)?.[0] ?? null;
}

/** A person's broad line of a kind, if it can be compared. */
function lineIn(person: Person, kind: LineKind): string | null {
  return broadLine(kind === 'maternal' ? person[7] : person[6]);
}

export interface CountedLine extends Line {
  readonly count: number;
}

/** The lines of a kind some people have, the most shared first. */
export function linesOf(people: readonly Person[], kind: LineKind): readonly CountedLine[] {
  const counts = new Map<string, number>();
  for (const person of people) {
    const name = lineIn(person, kind);
    if (name !== null) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ kind, name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** A place where someone has the line: its name, its region, and how many there do. */
export interface LinePlace {
  readonly name: string;
  readonly cell: number;
  readonly count: number;
}

/** The places among `rows` where someone has the line, but for the place asked from. */
export function placesSharing(
  data: AncientGenomes,
  rows: readonly number[],
  personAt: PersonAt,
  line: Line,
  from: string,
): readonly LinePlace[] {
  const found = new Map<string, LinePlace>();
  for (const row of rows) {
    const person = personAt(row);
    if (person === undefined || person[1] === from || lineIn(person, line.kind) !== line.name)
      continue;
    const cell = elementAt(data.genomes, row)[0];
    const key = `${String(cell)}:${person[1]}`;
    found.set(key, { name: person[1], cell, count: (found.get(key)?.count ?? 0) + 1 });
  }
  return [...found.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
