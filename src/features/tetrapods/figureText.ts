/**
 * "From fins to limbs" (#1728), its words: the key to the limbs' colours, as the globe's marks
 * take them, and the dashed bracket of an argued row; what each limb stage is, each with its
 * papers, the story's core; what the finds show; what each row of the tree holds; and the
 * disputes, both ways, and what could not be read, folded (`ui/storyFigure.ts`).
 */

import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { citations, claimList, figureKey, figureNotes, keyDot } from '../../ui/storyFigure';
import { svg } from '../../ui/storyTreeDrawing';
import type { Claim } from './finds';
import { DISPUTES, SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { STAGES } from './stages';

/** A short dashed line, as the tree's bracket to an argued row. */
function dashedTick(): SVGSVGElement {
  return svg(
    'svg',
    {
      class: 'tetrapod-argued-tick',
      viewBox: '0 0 18 10',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    svg('path', { d: 'M1 5H17', class: 'finds-bracket is-argued' }),
  );
}

/** The key: each limb stage's colour, then the dashed bracket of an argued row. */
export function stageKey(): HTMLElement {
  return figureKey('tetrapod-key', [
    ...STAGES.map((stage) => ({
      data: ['data-stage', stage.id] as const,
      mark: keyDot(`tetrapod-dot is-stage-${stage.id}`),
      label: stage.name,
    })),
    {
      data: ['data-stage', 'argued'] as const,
      mark: dashedTick(),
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
    { class: 'finds-claims tetrapod-named', 'aria-labelledby': id },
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

/** What each limb stage is, each with its papers: the story's core. */
export function stageClaims(): HTMLElement {
  return namedClaims(
    'tetrapod-stages-title',
    'What the limbs were',
    'tetrapod-stages',
    STAGES.map((stage) => ({ id: stage.id, name: stage.name, claim: stage.defined })),
  );
}

/** What the finds show, each claim with its papers. */
export function shownClaims(): HTMLElement {
  return claimList('tetrapod-shown-title', 'What the finds show', 'tetrapod-shown', SHOWN);
}

/** What each row of the tree holds, and what is argued about it. */
export function rowClaims(): HTMLElement {
  return namedClaims(
    'tetrapod-rows-title',
    'The rows of the tree',
    'tetrapod-rows',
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
