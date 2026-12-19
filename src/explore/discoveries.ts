/** Shortcuts to the same views as Explore, independent of the passage and paper indexes. */
import { words } from '../text/wordSearch';

export interface Discovery {
  readonly label: string;
  readonly detail?: string;
  readonly terms?: readonly string[];
  readonly open: () => void;
}

export type Discover = (query: string) => readonly Discovery[];

// A question on its own ("where can I…") shouldn't push the actual records out of view.
const COMMON = new Set('what how who did do why where when can i show me'.split(' '));
const tokens = (text: string) => words(text).filter((word) => !COMMON.has(word));

interface Indexed {
  action: Discovery;
  names: string[][];
  all: Set<string>;
}

/** A whole name or alias wins. Then prefer matches in the title to related questions.
 * Words can come from different phrases on one view, as in "King Herod eclipse". */
function score(query: string[], { names, all }: Indexed): number {
  if (query.every((term) => all.has(term))) {
    const full = names.findIndex((name) => query.every((word) => name.includes(word)));
    if (
      names.some(
        (name) => name.length === query.length && name.every((word) => query.includes(word)),
      )
    )
      return 5;
    return full === 0 ? 4 : full > 0 ? 3 : 2;
  }
  const last = query.at(-1);
  if (last === undefined || last.length < 3 || !query.slice(0, -1).every((word) => all.has(word)))
    return 0;
  return [...all].some((word) => word.startsWith(last)) ? 1 : 0;
}

/** Index the small catalogue on first use. Only the chosen action loads the view's data. */
export function discoverySearch(catalogue: () => readonly Discovery[]): Discover {
  let index: Indexed[] | undefined;
  return (query) => {
    const terms = [...new Set(tokens(query))];
    if (!terms.some((word) => word.length >= 2)) return [];
    index ??= catalogue().map((action) => {
      const names = [action.label, ...(action.terms ?? [])].map((name) => [
        ...new Set(tokens(name)),
      ]);
      return { action, names, all: new Set(names.flat()) };
    });
    return index
      .map((item) => ({ action: item.action, score: score(terms, item) }))
      .filter((match) => match.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map(({ action }) => action);
  };
}
