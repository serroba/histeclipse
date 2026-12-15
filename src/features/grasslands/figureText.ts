/**
 * "Where the grass spread" (#1781), its words: the key to the kinds of evidence' colours, as the
 * globe's marks take them, and a dashed outline; what each kind can tell and what it cannot, with
 * its papers; what the finds show; and, folded, the disputes both ways and what could not be read
 * (`ui/storyFigure.ts`).
 */

import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { citations, claimList, figureKey, figureNotes, keyDot } from '../../ui/storyFigure';
import { DISPUTES } from './disputes';
import { EVIDENCE } from './evidence';
import { SHOWN, UNREAD } from './notes';
import { evidenceClass } from './view';

/** The key: each kind of evidence's colour, and a dashed outline. */
export function evidenceKey(): HTMLElement {
  return figureKey('grass-key', [
    ...EVIDENCE.map((kind) => ({
      data: ['data-evidence', kind.id] as const,
      mark: keyDot(`grass-dot ${evidenceClass(kind.id)}`),
      label: kind.name,
    })),
    {
      data: ['data-evidence', 'disputed'] as const,
      mark: keyDot('grass-dot is-disputed'),
      label: 'Reading argued',
    },
  ]);
}

/** What each kind of evidence can tell and what it cannot, each name leading, its papers linked. */
export function evidenceClaims(): HTMLElement {
  const id = 'grass-evidence-title';
  return element(
    'section',
    { class: 'finds-claims grass-named', 'aria-labelledby': id },
    element('h3', { id }, 'Six kinds of evidence'),
    element(
      'ul',
      { 'data-testid': 'grass-evidence' },
      ...EVIDENCE.map((kind) =>
        element(
          'li',
          { 'data-item': kind.id },
          element('strong', {}, kind.name),
          '. ',
          ...citedText(kind.defined.text),
          ...citations(kind.defined.sources),
        ),
      ),
    ),
  );
}

/** What the finds show, each claim with its papers. */
export function shownClaims(): HTMLElement {
  return claimList('grass-shown-title', 'What the finds show', 'grass-shown', SHOWN);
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
