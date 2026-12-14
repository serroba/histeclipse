/**
 * "Who built the reefs" (#1770), its words: the key to the builder groups' colours, as the globe's
 * marks take them, a dashed outline, a crisis's band and an extinction with no reef crisis; what
 * each builder group is, with its papers; what the finds show; the crises, each with the
 * extinction the site tells beside it where there is one; and, folded, the disputes both ways and
 * what could not be read (`ui/storyFigure.ts`).
 */

import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { citations, claimList, figureKey, figureNotes, keyDot } from '../../ui/storyFigure';
import { svg } from '../../ui/storyTreeDrawing';
import { BUILDERS } from './builders';
import { CRISES, NO_CRISIS, type Crisis } from './crises';
import { DISPUTES } from './disputes';
import type { Claim } from './finds';
import { SHOWN, UNREAD } from './notes';

/** A small drawing for the key, `child` in an 18 × 10 box. */
function keyShape(child: SVGElement): SVGSVGElement {
  return svg(
    'svg',
    { class: 'reef-key-shape', viewBox: '0 0 18 10', 'aria-hidden': 'true', focusable: 'false' },
    child,
  );
}

/** The key: each builder group's colour, a dashed outline, a crisis and a no-crisis line. */
export function builderKey(): HTMLElement {
  return figureKey('reef-key', [
    ...BUILDERS.map((group) => ({
      data: ['data-builders', group.id] as const,
      mark: keyDot(`reef-dot is-builders-${group.id}`),
      label: group.name,
    })),
    {
      data: ['data-builders', 'disputed'] as const,
      mark: keyDot('reef-dot is-disputed'),
      label: 'Who built it, or whether it was a reef, argued',
    },
    {
      data: ['data-builders', 'crisis'] as const,
      mark: keyShape(
        svg('rect', { x: '4', y: '0', width: '10', height: '10', class: 'reef-crisis-band' }),
      ),
      label: 'A reef crisis',
    },
    {
      data: ['data-builders', 'no-crisis'] as const,
      mark: keyShape(svg('path', { d: 'M9 1V9', class: 'reef-no-crisis' })),
      label: 'An extinction with no reef crisis',
    },
  ]);
}

/** A titled list of named claims, each name leading, `extra` after its papers. */
function namedClaims(
  id: string,
  title: string,
  testId: string,
  items: readonly {
    readonly id: string;
    readonly name: string;
    readonly claim: Claim;
    readonly extra?: readonly (Node | string)[];
  }[],
): HTMLElement {
  return element(
    'section',
    { class: 'finds-claims reef-named', 'aria-labelledby': id },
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
          ...(item.extra ?? []),
        ),
      ),
    ),
  );
}

/** What each builder group is, each with its papers. */
export function builderClaims(): HTMLElement {
  return namedClaims(
    'reef-builders-title',
    'The builders',
    'reef-builders',
    BUILDERS.map((group) => ({ id: group.id, name: group.name, claim: group.defined })),
  );
}

/** What the finds show, each claim with its papers. */
export function shownClaims(): HTMLElement {
  return claimList('reef-shown-title', 'What the finds show', 'reef-shown', SHOWN);
}

/**
 * A link that opens the site at an extinction the extinctions layer tells, both layers on: the
 * extinction stories link from here.
 */
function extinctionLink(crisis: Crisis): (Node | string)[] {
  const extinction = crisis.extinction;
  if (extinction === undefined) return [];
  return [
    ' On the site: ',
    element(
      'a',
      {
        class: 'reef-extinction-link',
        href: `?layers=reefs,extinctions&ma=${String(extinction.ma)}&scale=all`,
        'data-extinction': extinction.id,
      },
      extinction.title,
    ),
    '.',
  ];
}

/** The crises, each with its papers and its extinction; then the extinctions with none. */
export function crisisClaims(): HTMLElement {
  return namedClaims('reef-crises-title', 'The reef crises', 'reef-crises', [
    ...CRISES.map((crisis) => ({
      id: crisis.id,
      name: crisis.name,
      claim: crisis.claim,
      extra: extinctionLink(crisis),
    })),
    ...NO_CRISIS.map((each) => ({ id: each.id, name: each.name, claim: each.claim })),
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
