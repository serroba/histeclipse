/**
 * Prose with its citations as links (#1620): `[Allen & Etienne](allenEtienne2008)` shows as
 * "Allen & Etienne", leading to the paper's DOI, and `[Villmoare et al.](doi:10.1126/science.aaa1343)`
 * to the DOI it names (#1643). The nodes are made in `sources/citedNodes.ts`, below the tiers
 * that draw, so a story's legend makes them the same way (#1626).
 */

import { citedNodes } from '../sources/citedNodes';
import { element } from './dom';

/** The prose's nodes: text as text, each citation a link out. */
export function citedText(text: string): (Node | string)[] {
  return citedNodes(text);
}

/** A paragraph of such prose. */
export function citedParagraph(text: string): HTMLParagraphElement {
  return element('p', {}, ...citedText(text));
}
