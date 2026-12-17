/**
 * "Traces of first life" (#1765), its words: the key to the kinds of evidence by their colours, as
 * the globe's marks take them, the outlines of a disputed find and a withdrawn record, and the
 * context drawn; what each kind of evidence is, with how it misleads, the story's core; what the
 * finds show; what the context rests on; and the disputes, both ways, and what could not be read,
 * folded (`ui/storyFigure.ts`).
 */

import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { citations, claimList, figureKey, figureNotes, keyDot } from '../../ui/storyFigure';
import { svg } from '../../ui/storyTreeDrawing';
import {
  CYANOBACTERIA_CLOCKS,
  EARTH_MARKS,
  GREAT_OXIDATION,
  IMPACT_READINGS,
  LUCA_CLOCKS,
} from './context';
import { DISPUTES } from './disputes';
import { EVIDENCE } from './evidence';
import type { Claim } from './finds';
import { SHOWN, UNREAD } from './notes';
import { rowName } from './rows';

/** A small drawing for the key, `child` in an 18 × 10 box. */
function keyShape(child: SVGElement): SVGSVGElement {
  return svg(
    'svg',
    {
      class: 'first-life-key-shape',
      viewBox: '0 0 18 10',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    child,
  );
}

/** The key: each kind's colour, the two outlines, then what the context rows draw. */
export function evidenceKey(): HTMLElement {
  return figureKey('first-life-key', [
    ...EVIDENCE.map((kind) => ({
      data: ['data-evidence', kind.id] as const,
      mark: keyDot(`first-life-dot is-evidence-${kind.id}`),
      label: kind.name,
    })),
    {
      data: ['data-evidence', 'disputed'] as const,
      mark: keyDot('first-life-dot is-disputed'),
      label: 'Disputed: its card says how',
    },
    {
      data: ['data-evidence', 'withdrawn'] as const,
      mark: keyDot('first-life-dot is-withdrawn'),
      label: 'Withdrawn by its own authors',
    },
    {
      data: ['data-evidence', 'clock'] as const,
      mark: keyShape(
        svg('rect', { x: '1', y: '3.5', width: '16', height: '3', class: 'first-life-clock' }),
      ),
      label: 'A molecular clock’s range, its best age ticked',
    },
    {
      data: ['data-evidence', 'oxidation'] as const,
      mark: keyShape(
        svg('rect', {
          x: '1',
          y: '1',
          width: '16',
          height: '8',
          class: 'first-life-oxidation-band',
        }),
      ),
      label: 'The Great Oxidation',
    },
  ]);
}

/** A titled list of named claims, each name leading. */
function namedClaims(
  id: string,
  title: string,
  testId: string,
  items: readonly { readonly id: string; readonly name: string; readonly claim: Claim }[],
): HTMLElement {
  return element(
    'section',
    { class: 'finds-claims first-life-named', 'aria-labelledby': id },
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

/** What each kind of evidence is, and how it misleads: the story's core. */
export function evidenceClaims(): HTMLElement {
  return namedClaims(
    'first-life-evidence-title',
    'Kinds of evidence',
    'first-life-evidence',
    EVIDENCE.map((kind) => ({ id: kind.id, name: kind.name, claim: kind.defined })),
  );
}

/** What the finds show, each claim with its papers. */
export function shownClaims(): HTMLElement {
  return claimList('first-life-shown-title', 'What the finds show', 'first-life-shown', SHOWN);
}

/** What the context rows and the band draw, each with its papers. */
export function contextClaims(): HTMLElement {
  const spans = (row: 'impacts' | 'luca' | 'cyanobacteria', list: typeof IMPACT_READINGS) =>
    list.map((span) => ({
      id: `${row}-${span.id}`,
      name: `${rowName(row)}: ${span.label}`,
      claim: span.claim,
    }));
  return namedClaims('first-life-context-title', 'The context', 'first-life-context', [
    ...EARTH_MARKS.map((mark) => ({
      id: `earth-${mark.id}`,
      name: `${rowName('earth')}: ${mark.label}`,
      claim: mark.claim,
    })),
    ...spans('impacts', IMPACT_READINGS),
    ...spans('luca', LUCA_CLOCKS),
    ...spans('cyanobacteria', CYANOBACTERIA_CLOCKS),
    { id: 'great-oxidation', name: 'The Great Oxidation', claim: GREAT_OXIDATION.claim },
  ]);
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
