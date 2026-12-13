/**
 * Prose with its citations as links, as DOM nodes (#1620): `[Allen & Etienne](allenEtienne2008)`
 * shows as "Allen & Etienne", leading to the paper's DOI, and `[Villmoare et al.](doi:10.1126/science.aaa1343)`
 * to the DOI it names (#1643). An id the registry does not know shows as its words alone;
 * cite.lint.test.ts fails on it before it ships.
 *
 * Here, below the tiers that draw (#378), so a story's legend can link its studies as the panels
 * do (#1626); the panels take it through `ui/citedText.ts`.
 */

import { citeHref, citeParts } from './cite';

/** The prose's nodes: text as text, each citation a link out. */
export function citedNodes(text: string): (Node | string)[] {
  return citeParts(text).map((part) => {
    if (typeof part === 'string') return part;
    const href = citeHref(part.id);
    if (href === null) return part.label;
    const link = document.createElement('a');
    link.className = 'cite';
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = part.label;
    return link;
  });
}
