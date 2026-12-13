/**
 * Citations in the site's prose (#1620): a study named in a sentence links to it where it is
 * named, not only in the list of sources under it. Prose writes `[Allen & Etienne](allenEtienne2008)`:
 * the words read, then the source's id in sources.json; the page shows the words as a link to the
 * source's DOI, or to its link when it has none (noDoi.json says why).
 *
 * A study the registry does not hold, named in a served file, cites its DOI instead:
 * `[Villmoare et al.](doi:10.1126/science.aaa1343)` (#1643).
 *
 * `bareCitations` finds the studies still named without the markup, for the ratchet in
 * cite.lint.test.ts.
 *
 * Pure.
 */

import { MARKUP } from '../util/citeMarkup';
import { doiOf, SOURCES, type SourceId } from './registry';

// The grammar is below the data files that hold it (#1644); it is read here as before.
export { citeParts, plainText } from '../util/citeMarkup';

const DOI_PREFIX = 'doi:';

/** The registry ids the prose cites (a `doi:` citation names no source). */
export function citedIds(text: string): string[] {
  return [...text.matchAll(MARKUP)]
    .map((match) => match[2] ?? '')
    .filter((id) => !id.startsWith(DOI_PREFIX));
}

/**
 * Where a citation leads: a `doi:` to the DOI; a source to its DOI, else its link; null for an
 * id the registry lacks.
 */
export function citeHref(id: string): string | null {
  if (id.startsWith(DOI_PREFIX)) return `https://doi.org/${id.slice(DOI_PREFIX.length)}`;
  if (!Object.hasOwn(SOURCES, id)) return null;
  const source = SOURCES[id as SourceId];
  const doi = doiOf(source);
  return doi === null ? source.url : `https://doi.org/${doi}`;
}

const NAME = String.raw`\p{Lu}[\p{L}'’-]+`;
/**
 * A study named the way the prose names one: "Hoffman et al.", "Allen & Etienne", "Hoffman
 * (2017)", "(Evans 2000)". A single name with no year, "(Evans)", reads like any other word in
 * brackets, so it is not counted.
 */
const BARE = new RegExp(
  [
    String.raw`${NAME} et al\.`,
    String.raw`${NAME} & ${NAME}`,
    String.raw`${NAME}(?:’s)? \((?:1[6-9]|20)\d\d[a-z]?\)`,
    String.raw`\(${NAME},? (?:1[6-9]|20)\d\d[a-z]?[);,]`,
  ].join('|'),
  'gu',
);

/**
 * Words the pattern takes for a study and are not one: a month before a year, "(January 1986)";
 * a body named with "&", "U.S. Fish & Wildlife". Each match is checked against these whole.
 */
const NOT_STUDIES = [
  /^\((?:January|February|March|April|May|June|July|August|September|October|November|December|Spring|Summer|Autumn|Fall|Winter),? \d{4}/u,
  /^(?:Fish & Wildlife|Research & Development|Science & Technology|Arts & Sciences|Atmospheric & Space|Earth & Planetary|Ecology & Evolution|Marine & Freshwater)/u,
];

/** The studies the prose names without linking them. */
export function bareCitations(text: string): string[] {
  return [...plainTextWithoutCitations(text).matchAll(BARE)]
    .map((match) => match[0])
    .filter((found) => !NOT_STUDIES.some((pattern) => pattern.test(found)));
}

/** The prose with its linked citations taken out, so only the bare ones are left to count. */
function plainTextWithoutCitations(text: string): string {
  return text.replace(MARKUP, ' ');
}
