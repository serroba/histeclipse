/**
 * The people who wrote the papers the site cites, found by name: "Tim White" finds Tim D. White,
 * "asfaw" Berhane Asfaw, and "T White" both Tim D. and any other T. White. Pure.
 */

import { spokenName, type PaperAuthors } from '../../data/paperAuthors';
import { terms } from './terms';

export interface PersonHit {
  readonly name: string;
  /** The DOIs of what they wrote. */
  readonly papers: readonly string[];
}

interface Entry extends PersonHit {
  readonly surname: readonly string[];
  readonly all: readonly string[];
}

/** Whether a word typed is one of a name's, or its initial. */
const says = (name: readonly string[], word: string): boolean =>
  name.some((part) => part === word || (word.length === 1 && part.startsWith(word)));

export interface PeopleIndex {
  /**
   * Those whose name holds every word typed, the surname in full first, then who wrote most;
   * with `typing`, the last word may be only a name's beginning. Without, one word alone must be
   * the surname: "Virginia" is more likely the place.
   */
  find(query: string, typing: boolean): PersonHit[];
}

export function peopleIndex(credits: PaperAuthors): PeopleIndex {
  const written = new Map<number, string[]>();
  for (const paper of credits.papers) {
    for (const author of paper.authors) {
      const theirs = written.get(author);
      if (theirs === undefined) written.set(author, [paper.doi]);
      else theirs.push(paper.doi);
    }
  }
  const entries = credits.people.map((name, i): Entry => ({
    name: spokenName(name),
    papers: written.get(i) ?? [],
    surname: terms(name.split(', ', 1)[0] ?? ''),
    all: terms(name),
  }));
  return {
    find(query, typing) {
      const asked = terms(query);
      // One letter is anyone's initial.
      if (!asked.some((word) => word.length > 1)) return [];
      const last = asked.length - 1;
      const named = (entry: Entry): boolean =>
        asked.every(
          (word, i) =>
            says(entry.all, word) ||
            (typing && i === last && entry.all.some((part) => part.startsWith(word))),
        );
      const exact = (entry: Entry): number =>
        entry.surname.length > 0 && entry.surname.every((part) => asked.includes(part)) ? 1 : 0;
      return entries
        .filter((entry) => named(entry) && (typing || asked.length > 1 || exact(entry) === 1))
        .sort(
          (a, b) =>
            exact(b) - exact(a) ||
            b.papers.length - a.papers.length ||
            a.name.localeCompare(b.name, 'en'),
        );
    },
  };
}
