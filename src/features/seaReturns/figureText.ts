/**
 * "Returns to the sea" (#1753), its words: the key to the stages' colours, as the globe's marks
 * take them, the tick where a row went back and the dashed bracket of an argued row; what each
 * stage is, each with its papers, the story's core; what the returns share; what each row holds;
 * and the disputes, both ways, and what could not be read, folded (`ui/storyFigure.ts`).
 */

import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { citations, claimList, figureKey, figureNotes, keyDot } from '../../ui/storyFigure';
import { svg } from '../../ui/storyTreeDrawing';
import type { Claim } from './finds';
import { DISPUTES, SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { STAGES } from './stages';

/** A short line, drawn as `path`'s `d` with `className`, for the key. */
function keyLine(d: string, className: string): SVGSVGElement {
  return svg(
    'svg',
    {
      class: 'sea-return-key-line',
      viewBox: '0 0 18 10',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    svg('path', { d, class: className }),
  );
}

/** The key: each stage's colour, then the tick where a row went back, and an argued row. */
export function stageKey(): HTMLElement {
  return figureKey('sea-return-key', [
    ...STAGES.map((stage) => ({
      data: ['data-stage', stage.id] as const,
      mark: keyDot(`sea-return-dot is-stage-${stage.id}`),
      label: stage.name,
    })),
    {
      data: ['data-stage', 'returned'] as const,
      mark: keyLine('M9 1V9', 'sea-return-tick'),
      label: 'Went back, by its oldest find here',
    },
    {
      data: ['data-stage', 'argued'] as const,
      mark: keyLine('M1 5H17', 'finds-bracket is-argued'),
      label: 'Row argued',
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
    { class: 'finds-claims sea-return-named', 'aria-labelledby': id },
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

/** What each stage is, each with its papers: the story's core. */
export function stageClaims(): HTMLElement {
  return namedClaims(
    'sea-return-stages-title',
    'How far back to the sea',
    'sea-return-stages',
    STAGES.map((stage) => ({ id: stage.id, name: stage.name, claim: stage.defined })),
  );
}

/** What the returns share, each claim with its papers. */
export function shownClaims(): HTMLElement {
  return claimList('sea-return-shown-title', 'What the returns share', 'sea-return-shown', SHOWN);
}

/** What each row of the tree holds, and what is argued about it. */
export function rowClaims(): HTMLElement {
  return namedClaims(
    'sea-return-rows-title',
    'The returns',
    'sea-return-rows',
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
