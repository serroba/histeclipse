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
const YEAR = String.raw`(?:1[6-9]|20)\d\d[a-z]?`;
/**
 * A study named the way the prose names one: "Hoffman et al.", "Allen & Etienne", "Hoffman
 * (2017)", "(Evans 2000)". A single name with no year, "(Evans)", reads like any other word in
 * brackets, so it is not counted. Nor are people listed by their whole names, "Patricia Pilatti &
 * Diego Astúa" (a picture's makers, #1646): a capitalised word after the second name makes it a
 * person's, or a body's, "Geological & Geophysical Surveys". Two names joined by "and" are a
 * study only with a year (#1725): "Hildreth and Fierstein, 2000", "(Barberi and Varet 1970)";
 * without one, "Africa and Asia" is just two places.
 */
const BARE = new RegExp(
  [
    String.raw`${NAME} and ${NAME}(?:’s)?,? \(?${YEAR}(?![\d\p{L}])`,
    String.raw`${NAME} et al\.`,
    String.raw`${NAME} & ${NAME}(?![\p{L}'’-]| \p{Lu})`,
    String.raw`${NAME}(?:’s)? \(${YEAR}\)`,
    String.raw`\(${NAME},? ${YEAR}[);,]`,
  ].join('|'),
  'gu',
);

/**
 * A DOI written right after a study, before the next clause: "Osman et al. 2021, Nature 599:
 * 239, doi:10.1038/s41586-021-03984-4". The served files' headers credit their sources so
 * (#1318); the identifier is there where the study is named, so the study is not bare.
 */
const DOI_AFTER = /^[^;]*?(?:\bdoi:\s?10\.|doi\.org\/10\.)/u;

/**
 * Words the pattern takes for a study and are not one: a month before a year, "(January 1986)";
 * a body named with "&", "U.S. Fish & Wildlife"; places named with "&", "Kangaroo & Echidna
 * Shelter" (a radiocarbon site), "Marcellino & Pietro" (a burial in Italy), "Cripple Creek &
 * Victor" (a gold mine in Colorado, #2076); "Day & Haghe", the
 * lithographers of a picture; two planets together, "Jupiter & Saturn"; things named with a year, "Hausberg Tarn (1986)", "the Andromeda
 * Galaxy (1923)", "The Century Dictionary (1911)". Each match is checked against these whole.
 */
const NOT_STUDIES = [
  /^\((?:January|February|March|April|May|June|July|August|September|October|November|December|Spring|Summer|Autumn|Fall|Winter),? \d{4}/u,
  /^(?:Fish & Wildlife|Research & Development|Science & Technology|Arts & Sciences|Atmospheric & Space|Earth & Planetary|Ecology & Evolution|Marine & Freshwater|Kangaroo & Ech[a-z]+|NASA & (?:CSA|ESA)|Marcellino & Pietro|Creek & Victor|Day & Haghe|(?:Mercury|Venus|Earth|Mars|Jupiter|Saturn|Uranus|Neptune) & (?:Mercury|Venus|Earth|Mars|Jupiter|Saturn|Uranus|Neptune|the Moon)\b)/u,
  /^(?:Tarn|Chala|Galaxy|Universe|Centre|Quaoar|Dictionary|Interior|Map) \(/u,
  // Two months, "in February and March 1974", and a journal's name, "Volcanology and Seismology (2004)" (#1725).
  /^(?:January|February|March|April|May|June|July|August|September|October|November|December) and /u,
  /^Volcanology and Seismology\b/u,
  // A country in The Shift Data Portal's table, "Russian Federation & USSR" (#2074).
  /^Federation & USSR\b/u,
];

/** The studies the prose names without linking them. */
export function bareCitations(text: string): string[] {
  const plain = plainTextWithoutCitations(text);
  const found = [...plain.matchAll(BARE)];
  return found
    .filter((match, at) => {
      const end = match.index + match[0].length;
      const next = found[at + 1]?.index ?? plain.length;
      return !DOI_AFTER.test(plain.slice(end, next));
    })
    .map((match) => match[0])
    .filter((found) => !NOT_STUDIES.some((pattern) => pattern.test(found)));
}

/** The prose with its linked citations taken out, so only the bare ones are left to count. */
function plainTextWithoutCitations(text: string): string {
  return text.replace(MARKUP, ' ');
}
