/**
 * "The dinosaur tree" (#1767), its words: the key to the lineages' colours, as the globe's marks
 * take them, a dashed outline, an argued row, Ornithoscelida's dashed second parent, the Carnian
 * rains and the impact; what each lineage is, each with its papers; what the finds show; what each
 * row holds; and, folded, the disputes both ways and what could not be read (`ui/storyFigure.ts`).
 */

import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { citations, claimList, figureKey, figureNotes, keyDot } from '../../ui/storyFigure';
import { svg } from '../../ui/storyTreeDrawing';
import { DISPUTES } from './disputes';
import type { Claim } from './finds';
import { LINEAGES } from './lineage';
import { SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';

/** A short mark, drawn as `child` in a small box, for the key. */
function keyMark(child: SVGElement): SVGSVGElement {
  return svg(
    'svg',
    {
      class: 'dinosaur-key-line',
      viewBox: '0 0 18 10',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    child,
  );
}

/**
 * The key: each lineage's colour; a dashed outline; an argued row; Ornithoscelida's second parent;
 * the Carnian rains and the impact.
 */
export function lineageKey(): HTMLElement {
  return figureKey('dinosaur-key', [
    ...LINEAGES.map((lineage) => ({
      data: ['data-lineage', lineage.id] as const,
      mark: keyDot(`dinosaur-dot is-lineage-${lineage.id}`),
      label: lineage.name,
    })),
    {
      data: ['data-lineage', 'argued-find'] as const,
      mark: keyDot('dinosaur-dot is-lineage-end is-disputed'),
      label: 'Place or claim argued',
    },
    {
      data: ['data-lineage', 'argued-row'] as const,
      mark: keyMark(svg('path', { d: 'M1 5H17', class: 'finds-bracket is-argued' })),
      label: 'Row argued',
    },
    {
      data: ['data-lineage', 'ornithoscelida'] as const,
      mark: keyMark(svg('path', { d: 'M3 1V9H17', class: 'finds-bracket is-argued' })),
      label: 'Ornithoscelida’s tree, the 2017 alternative',
    },
    {
      data: ['data-lineage', 'pluvial'] as const,
      mark: keyMark(
        svg('rect', { x: '6', y: '0', width: '6', height: '10', class: 'dinosaur-pluvial' }),
      ),
      label: 'Carnian Pluvial Episode, 234–232 Ma',
    },
    {
      data: ['data-lineage', 'k-pg'] as const,
      mark: keyMark(svg('path', { d: 'M9 1V9', class: 'dinosaur-impact-line' })),
      label: 'The impact, 66 Ma',
    },
  ]);
}

/** A titled list of named claims, each name leading, its papers linked. */
function namedClaims(
  id: string,
  title: string,
  testId: string,
  items: readonly { readonly id: string; readonly name: string; readonly claim: Claim }[],
): HTMLElement {
  return element(
    'section',
    { class: 'finds-claims dinosaur-named', 'aria-labelledby': id },
    element('h3', { id }, title),
    element(
      'ul',
      { 'data-testid': testId },
      ...items.map((item) =>
        element(
          'li',
          { 'data-item': item.id },
          element('strong', {}, item.name),
          '. ',
          ...citedText(item.claim.text),
          ...citations(item.claim.sources),
        ),
      ),
    ),
  );
}

/** What each lineage is, each with its papers. */
export function lineageClaims(): HTMLElement {
  return namedClaims(
    'dinosaur-lineages-title',
    'The lineages',
    'dinosaur-lineages',
    LINEAGES.map((lineage) => ({ id: lineage.id, name: lineage.name, claim: lineage.defined })),
  );
}

/** What the finds show, each claim with its papers. */
export function shownClaims(): HTMLElement {
  return claimList('dinosaur-shown-title', 'What the finds show', 'dinosaur-shown', SHOWN);
}

/** What each row of the tree holds, and what is argued about it. */
export function rowClaims(): HTMLElement {
  return namedClaims(
    'dinosaur-rows-title',
    'The branches',
    'dinosaur-rows',
    ROWS.map((row) => ({ id: row.id, name: row.name, claim: row.about })),
  );
}

/** The disputes, both ways, and what could not be read, folded. */
export function disputeNotes(): HTMLElement {
  return figureNotes([
    ...DISPUTES.map((dispute) => ({
      id: dispute.id,
      title: dispute.title,
      claims: dispute.claims,
    })),
    { id: 'unread', title: 'What could not be read', claims: [UNREAD] },
  ]);
}
