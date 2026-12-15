/**
 * "How they walked" (#1786), its words: the key to the walks' colours, as the globe's marks take
 * them, a dashed outline, an argued row and a row outside the bush; what each walk means and what
 * the bones and tracks can tell, each with its papers; what the finds show; what each row holds;
 * and, folded, the disputes both ways and what could not be read (`ui/storyFigure.ts`).
 */

import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { citations, claimList, figureKey, figureNotes, keyDot } from '../../ui/storyFigure';
import { svg } from '../../ui/storyTreeDrawing';
import { DISPUTES } from './disputes';
import type { Claim } from './finds';
import { SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { walkClass } from './view';
import { WALKS } from './walks';

/** A short mark, drawn as `child` in a small box, for the key. */
function keyMark(child: SVGElement): SVGSVGElement {
  return svg(
    'svg',
    { class: 'ape-key-line', viewBox: '0 0 18 10', 'aria-hidden': 'true', focusable: 'false' },
    child,
  );
}

/** The key: each walk's colour, the argued one dashed; and an argued row. */
export function walkKey(): HTMLElement {
  return figureKey('ape-key', [
    ...WALKS.map((walk) => ({
      data: ['data-walk', walk.id] as const,
      mark: keyDot(`ape-dot ${walkClass(walk.id)}${walk.id === 'argued' ? ' is-disputed' : ''}`),
      label: walk.name,
    })),
    {
      data: ['data-walk', 'argued-row'] as const,
      mark: keyMark(svg('path', { d: 'M1 5H17', class: 'finds-bracket is-argued' })),
      label: 'Branch argued',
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
    { class: 'finds-claims ape-named', 'aria-labelledby': id },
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

/** What each walk of the key means, and what its evidence can tell. */
export function walkClaims(): HTMLElement {
  return namedClaims(
    'ape-walks-title',
    'Reading a walk from bones and tracks',
    'ape-walks',
    WALKS.map((walk) => ({ id: walk.id, name: walk.name, claim: walk.defined })),
  );
}

/** What the finds show, each claim with its papers. */
export function shownClaims(): HTMLElement {
  return claimList('ape-shown-title', 'What the finds show', 'ape-shown', SHOWN);
}

/** What each row of the bush holds, and what is argued about it. */
export function rowClaims(): HTMLElement {
  return namedClaims(
    'ape-rows-title',
    'The branches',
    'ape-rows',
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
