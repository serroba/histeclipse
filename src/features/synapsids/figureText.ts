/**
 * "From jaw to ear" (#1759), its words: the key to the jaw stages' colours, as the globe's marks
 * take them, the dashed bracket of an argued row and the end-Permian's line; what each stage is,
 * each with its papers, the story's core; what the finds show; what each row holds, its first
 * appearance where a paper read gives one; and the disputes, both ways, and what could not be
 * read, folded (`ui/storyFigure.ts`).
 */

import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { citations, claimList, figureKey, figureNotes, keyDot } from '../../ui/storyFigure';
import { svg } from '../../ui/storyTreeDrawing';
import { DISPUTES } from './disputes';
import type { Claim } from './finds';
import { SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { STAGES } from './stages';

/** A short line, drawn as `path`'s `d` with `className`, for the key. */
function keyLine(d: string, className: string): SVGSVGElement {
  return svg(
    'svg',
    {
      class: 'synapsid-key-line',
      viewBox: '0 0 18 10',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    svg('path', { d, class: className }),
  );
}

/** The key: each stage's colour, then an argued row, and the end-Permian's line. */
export function stageKey(): HTMLElement {
  return figureKey('synapsid-key', [
    ...STAGES.map((stage) => ({
      data: ['data-stage', stage.id] as const,
      mark: keyDot(`synapsid-dot is-stage-${stage.id}`),
      label: stage.name,
    })),
    {
      data: ['data-stage', 'argued-row'] as const,
      mark: keyLine('M1 5H17', 'finds-bracket is-argued'),
      label: 'Row argued',
    },
    {
      data: ['data-stage', 'end-permian'] as const,
      mark: keyLine('M9 1V9', 'synapsid-extinction-line'),
      label: 'End-Permian extinction, in the sea',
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
    { class: 'finds-claims synapsid-named', 'aria-labelledby': id },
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

/** What each stage of the jaw and ear is, each with its papers: the story's core. */
export function stageClaims(): HTMLElement {
  return namedClaims(
    'synapsid-stages-title',
    'The jaw joint and the middle ear',
    'synapsid-stages',
    STAGES.map((stage) => ({ id: stage.id, name: stage.name, claim: stage.defined })),
  );
}

/** What the finds show, each claim with its papers. */
export function shownClaims(): HTMLElement {
  return claimList('synapsid-shown-title', 'What the finds show', 'synapsid-shown', SHOWN);
}

/** What each row of the tree holds, its first appearance, and what is argued about it. */
export function rowClaims(): HTMLElement {
  return namedClaims(
    'synapsid-rows-title',
    'The branches',
    'synapsid-rows',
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
