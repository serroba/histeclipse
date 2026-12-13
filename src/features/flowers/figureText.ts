/**
 * "How flowers arose" (#1599), its words: the key to the kinds of evidence, each drawn and
 * coloured as the globe's marks, and the hatched dot of a claim argued; the two beginnings' key;
 * when and where flowering plants began, each claim with its papers; and the story's notes, each
 * folded (`ui/storyFigure.ts`).
 */

import { element } from '../../ui/dom';
import { claimList, figureKey, figureNotes, keyDot } from '../../ui/storyFigure';
import { svg } from '../../ui/storyTreeDrawing';
import { BEGINNINGS, KINDS, type FlowerKind } from './finds';
import { STORY_NOTES } from './notes';

/** Each kind drawn: a pollen grain with its furrows, a flower, a seed, a plant, a leaf, a beetle. */
const GLYPHS: Readonly<Record<FlowerKind, readonly string[]>> = {
  pollen: ['M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0z', 'M12 5.5v4M7 15.5l3-2M17 15.5l-3-2'],
  flower: [
    'M12 9.5C9.5 7 10 3 12 3s2.5 4 0 6.5z',
    'M12 14.5c-2.5 2.5-2 6.5 0 6.5s2.5-4 0-6.5z',
    'M9.5 12C7 9.5 3 10 3 12s4 2.5 6.5 0z',
    'M14.5 12c2.5-2.5 6.5-2 6.5 0s-4 2.5-6.5 0z',
    'M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0z',
  ],
  fruit: ['M6 12a6 8 0 1 0 12 0a6 8 0 1 0-12 0z', 'M12 6c-1.5 2-1.5 4 0 5.5'],
  plant: [
    'M12 21V5',
    'M12 10C9 10 7 8 6 5c3 0 5 2 6 5',
    'M12 14c3 0 5-2 6-5c-3 0-5 2-6 5',
    'M8 21h8',
  ],
  leaf: ['M5 19C5 10 10 5 19 5c0 9-5 14-14 14z', 'M5 19L15 9'],
  insect: [
    'M7.5 14a4.5 6 0 1 0 9 0a4.5 6 0 1 0-9 0z',
    'M10 6.5a2 2 0 1 0 4 0a2 2 0 1 0-4 0z',
    'M12 8v12',
    'M7.8 11L4 9M7.5 15H4M8 18l-3 2M16.2 11L20 9M16.5 15H20M16 18l3 2',
    'M11 5L9 2.5M13 5l2-2.5',
  ],
};

const ORDER: readonly FlowerKind[] = ['pollen', 'flower', 'fruit', 'plant', 'leaf', 'insect'];

function glyph(kind: FlowerKind): SVGSVGElement {
  return svg(
    'svg',
    {
      class: `finds-glyph flower-ink is-kind-${kind}`,
      viewBox: '0 0 24 24',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    ...GLYPHS[kind].map((d) => svg('path', { d })),
  );
}

/** The key: the six kinds drawn, then the hatched dot of a claim argued. */
export function kindKey(): HTMLElement {
  return figureKey('flower-key', [
    ...ORDER.map((kind) => ({
      data: ['data-kind', kind] as const,
      mark: glyph(kind),
      label: KINDS[kind],
    })),
    {
      data: ['data-kind', 'argued'] as const,
      mark: keyDot('flower-dot is-argued'),
      label: 'Argued to be a flowering plant',
    },
  ]);
}

/** The two beginnings' key: drawn alike, neither preferred. */
export function beginningsKey(): HTMLElement {
  return element(
    'ul',
    { class: 'flower-beginnings-key', 'aria-label': 'When flowering plants began' },
    element(
      'li',
      {},
      element('span', { class: 'flower-beginning-swatch is-clocks', 'aria-hidden': 'true' }),
      'By the molecular clocks',
    ),
    element(
      'li',
      {},
      element('span', { class: 'flower-beginning-swatch is-pollen', 'aria-hidden': 'true' }),
      'By the first accepted pollen',
    ),
  );
}

/** When and where flowering plants began, as argued, each claim with its papers. */
export function beginningClaims(): HTMLElement {
  return claimList(
    'flower-beginnings-title',
    'When and where flowering plants began',
    'flower-beginnings',
    BEGINNINGS,
  );
}

/** The story's notes, each folded under its title. */
export function storyNotes(): HTMLElement {
  return figureNotes(STORY_NOTES);
}
