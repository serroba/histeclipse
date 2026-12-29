/**
 * What counts as a link to a DOI, for the citation lint (#1643): one to doi.org itself, not to a
 * page that has it further along its address.
 *
 * Pure.
 */

const DOI_LINK = /^https?:\/\/(?:dx\.)?doi\.org\//u;

export const isDoiLink = (url: string): boolean => DOI_LINK.test(url);

/** Markdown with its links to doi.org taken out: a study linked there is cited. */
export function withoutDoiLinks(text: string): string {
  return text.replace(
    /\[[^\]\n]+\]\(https?:\/\/(?:dx\.)?doi\.org\/(?:[^\s()]|\([^\s()]*\))+\)/g,
    ' ',
  );
}
