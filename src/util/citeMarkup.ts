/**
 * The markup a study is cited by in prose (#1620, #1643): `[Allen & Etienne](allenEtienne2008)`,
 * a source's id in the registry, or `[Villmoare et al.](doi:10.1126/science.aaa1343)`. Only its
 * grammar is here, below the data files that hold it (#1644); where a citation leads is the
 * registry's to say, in `sources/cite.ts`.
 *
 * Pure.
 */

/** A run of prose: words as they are, or words citing a source. */
export type CitePart = string | { readonly label: string; readonly id: string };

/**
 * `[label](id)`: an id is a source key, letters and digits starting with a letter, or `doi:` and
 * a DOI, which may hold brackets of its own, as "10.1016/0012-821X(78)90089-9" does.
 */
export const MARKUP =
  /\[([^\]\n]+)\]\(([A-Za-z][A-Za-z0-9]*|doi:10\.\d{4,9}\/(?:[^\s()]|\([^\s()]*\))+)\)/g;

/** The prose split into its words and its citations, in order. */
export function citeParts(text: string): CitePart[] {
  const parts: CitePart[] = [];
  let at = 0;
  for (const match of text.matchAll(MARKUP)) {
    const [whole, label = '', id = ''] = match;
    if (match.index > at) parts.push(text.slice(at, match.index));
    parts.push({ label, id });
    at = match.index + whole.length;
  }
  if (at < text.length) parts.push(text.slice(at));
  return parts;
}

/** The prose as it reads, the markup gone: for search, titles and anything shown as plain text. */
export function plainText(text: string): string {
  return text.replace(MARKUP, '$1');
}
