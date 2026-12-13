/**
 * "Four wings" (#1763), its words: the key to the wings' colours, as the globe's marks take them,
 * the tick at a row's first age and the dashed bracket of a glider, a dead end or an argued row;
 * what each wing is made of, each with its papers, the story's core; what the finds show; what
 * each row holds; and, folded, the disputes, both ways, the open question, the oldest bats'
 * teeth and what could not be read (`ui/storyFigure.ts`).
 */

import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { citations, claimList, figureKey, figureNotes, keyDot } from '../../ui/storyFigure';
import { svg } from '../../ui/storyTreeDrawing';
import { DISPUTES } from './disputes';
import type { Claim } from './finds';
import { BAT_TEETH, OPEN_QUESTION, SHOWN, UNREAD } from './notes';
import { ROWS } from './rows';
import { STAGES } from './stages';

/** A short line, drawn as `path`'s `d` with `className`, for the key. */
function keyLine(d: string, className: string): SVGSVGElement {
  return svg(
    'svg',
    {
      class: 'flight-key-line',
      viewBox: '0 0 18 10',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    svg('path', { d, class: className }),
  );
}

/** The key: each wing's colour, then the tick at a row's first age, and a dashed row. */
export function wingKey(): HTMLElement {
  return figureKey('flight-key', [
    ...STAGES.map((stage) => ({
      data: ['data-stage', stage.id] as const,
      mark: keyDot(`flight-dot is-stage-${stage.id}`),
      label: stage.name,
    })),
    {
      data: ['data-stage', 'first'] as const,
      mark: keyLine('M9 1V9', 'flight-first-tick'),
      label: 'First in the rocks',
    },
    {
      data: ['data-stage', 'dashed'] as const,
      mark: keyLine('M1 5H17', 'finds-bracket is-argued'),
      label: 'Glider, dead end or argued: no powered flight',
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
    { class: 'finds-claims flight-named', 'aria-labelledby': id },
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

/** What each wing is made of, each with its papers: the story's core. */
export function wingClaims(): HTMLElement {
  return namedClaims(
    'flight-wings-title',
    'What the wing is made of',
    'flight-wings',
    STAGES.map((stage) => ({ id: stage.id, name: stage.name, claim: stage.defined })),
  );
}

/** What the finds show, each claim with its papers. */
export function shownClaims(): HTMLElement {
  return claimList('flight-shown-title', 'What the finds show', 'flight-shown', SHOWN);
}

/** What each row of the tree holds, its first age, and what is argued about it. */
export function rowClaims(): HTMLElement {
  return namedClaims(
    'flight-rows-title',
    'The rows',
    'flight-rows',
    ROWS.map((row) => ({ id: row.id, name: row.name, claim: row.about })),
  );
}

/** The disputes, both ways, the open question, the oldest teeth and what could not be read. */
export function disputeNotes(): HTMLElement {
  return figureNotes([
    ...DISPUTES.map((dispute) => ({
      id: dispute.id,
      title: dispute.title,
      claims: dispute.claims,
    })),
    {
      id: 'open-question',
      title: 'An open question: why only three vertebrate wings?',
      claims: OPEN_QUESTION,
    },
    { id: 'bat-teeth', title: 'The oldest bats: teeth, not skeletons', claims: [BAT_TEETH] },
    { id: 'unread', title: 'What could not be read', claims: [UNREAD] },
  ]);
}
