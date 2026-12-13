/**
 * Prose with its citations as links (#1620): `[Allen & Etienne](allenEtienne2008)` shows as
 * "Allen & Etienne", leading to the paper's DOI, and `[Villmoare et al.](doi:10.1126/science.aaa1343)`
 * to the DOI it names (#1643). An id the registry does not know shows as its words alone;
 * cite.lint.test.ts fails on it before it ships.
 */

import { citeHref, citeParts } from '../sources/cite';
import { element } from './dom';

/** The prose's nodes: text as text, each citation a link out. */
export function citedText(text: string): (Node | string)[] {
  return citeParts(text).map((part) => {
    if (typeof part === 'string') return part;
    const href = citeHref(part.id);
    return href === null
      ? part.label
      : element(
          'a',
          { class: 'cite', href, target: '_blank', rel: 'noopener noreferrer' },
          part.label,
        );
  });
}

/** A paragraph of such prose. */
export function citedParagraph(text: string): HTMLParagraphElement {
  return element('p', {}, ...citedText(text));
}
