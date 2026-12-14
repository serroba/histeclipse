/**
 * "The horse bush" (#1772), its words: the key to the stages' colours, toes and tooth crowns, as
 * the globe's marks take them, a dashed outline, an argued row and a second bracket; what each
 * stage is, each with its papers; what the finds show; what each row holds; and, folded, the
 * disputes both ways and what could not be read (`ui/storyFigure.ts`).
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
import { stageClass } from './view';

/** A short mark, drawn as `child` in a small box, for the key. */
function keyMark(child: SVGElement): SVGSVGElement {
  return svg(
    'svg',
    { class: 'horse-key-line', viewBox: '0 0 18 10', 'aria-hidden': 'true', focusable: 'false' },
    child,
  );
}

/** The key: each stage's colour; a dashed outline; an argued row; a second bracket. */
export function stageKey(): HTMLElement {
  return figureKey('horse-key', [
    ...STAGES.map((stage) => ({
      data: ['data-stage', String(stage.id)] as const,
      mark: keyDot(`horse-dot ${stageClass(stage.id)}`),
      label: stage.name,
    })),
    {
      data: ['data-stage', 'argued-find'] as const,
      mark: keyDot('horse-dot is-stage-unknown is-disputed'),
      label: 'Place, stage or claim argued',
    },
    {
      data: ['data-stage', 'argued-row'] as const,
      mark: keyMark(svg('path', { d: 'M1 5H17', class: 'finds-bracket is-argued' })),
      label: 'Row argued',
    },
    {
      data: ['data-stage', 'second-bracket'] as const,
      mark: keyMark(svg('path', { d: 'M3 1V9H17', class: 'finds-bracket is-argued' })),
      label: 'Another paper’s placement',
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
    { class: 'finds-claims horse-named', 'aria-labelledby': id },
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

/** What each stage of the key is, each with its papers. */
export function stageClaims(): HTMLElement {
  return namedClaims(
    'horse-stages-title',
    'Toes and teeth',
    'horse-stages',
    STAGES.map((stage) => ({ id: String(stage.id), name: stage.name, claim: stage.defined })),
  );
}

/** What the finds show, each claim with its papers. */
export function shownClaims(): HTMLElement {
  return claimList('horse-shown-title', 'What the finds show', 'horse-shown', SHOWN);
}

/** What each row of the bush holds, and what is argued about it. */
export function rowClaims(): HTMLElement {
  return namedClaims(
    'horse-rows-title',
    'The branches',
    'horse-rows',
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
