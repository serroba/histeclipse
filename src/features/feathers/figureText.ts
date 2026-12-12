/**
 * "How feathers evolved" (#1575), its words: the key to Prum's stages, each feather drawn and
 * coloured as the globe's marks; where feathers began, both ways, each claim with its papers;
 * and the story's notes, each folded.
 */

import { SOURCES, type SourceId } from '../../sources/registry';
import { element } from '../../ui/dom';
import { ORIGINS, STAGES, type Claim, type FeatherStage } from './finds';
import { svg } from './figureDrawing';
import { STORY_NOTES } from './notes';

/** A source's link, opening in a new tab. */
function sourceLink(id: SourceId): HTMLAnchorElement {
  const source = SOURCES[id];
  return element(
    'a',
    { href: source.url, target: '_blank', rel: 'noopener noreferrer' },
    source.name,
  );
}

/** Links to `ids`, between brackets, each once; nothing for none. */
function citations(ids: readonly SourceId[]): (Node | string)[] {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return [];
  return [
    ' ',
    element(
      'span',
      { class: 'feather-cites' },
      '(',
      ...unique.flatMap((id, index) => [...(index === 0 ? [] : ['; ']), sourceLink(id)]),
      ')',
    ),
  ];
}

/** A claim as a paragraph, its papers linked after it. */
function claimParagraph(claim: Claim): HTMLParagraphElement {
  return element('p', {}, claim.text, ...citations(claim.sources));
}

/** A stage's feather, drawn: I a filament, II a tuft, III branched, IV a closed vane, V asymmetric. */
const GLYPHS = {
  I: ['M12 21C10.5 15 13.5 9 12 3'],
  II: ['M12 21L6 4', 'M12 21L9 3', 'M12 21L12 3', 'M12 21L15 3', 'M12 21L18 4'],
  III: ['M12 22V3', 'M12 7L8 3.5M12 7L16 3.5', 'M12 12L7 8M12 12L17 8', 'M12 17L7 13M12 17L17 13'],
  IV: ['M12 2C17.5 6 17.5 14 12 19C6.5 14 6.5 6 12 2Z', 'M12 2V22'],
  V: ['M10.5 2C9 7 9 14 10.5 19C19.5 15 19.5 6 10.5 2Z', 'M10.5 2C11 9 11 15 10.5 22'],
} as const;

type DrawnStage = keyof typeof GLYPHS;

function glyph(stage: DrawnStage): SVGSVGElement {
  return svg(
    'svg',
    {
      class: `feather-glyph feather-ink is-stage-${stage}`,
      viewBox: '0 0 24 24',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    ...GLYPHS[stage].map((d) => svg('path', { d })),
  );
}

/** The key: the five stages drawn, then the marks for evidence too faint, indirect or argued. */
export function stageKey(): HTMLElement {
  const drawn: readonly [DrawnStage, string][] = [
    ['I', STAGES.I],
    ['II', 'Tuft (stage II)'],
    ['III', 'Branched (stage III)'],
    ['IV', STAGES.IV],
    ['V', STAGES.V],
  ];
  const marked: readonly FeatherStage[] = ['unclear', 'indirect', 'argued'];
  return element(
    'section',
    { class: 'feather-key', 'aria-label': 'Key' },
    element(
      'ul',
      { class: 'feather-key-list', 'data-testid': 'feather-key' },
      ...drawn.map(([stage, label]) =>
        element('li', { 'data-stage': stage }, glyph(stage), element('span', {}, label)),
      ),
      ...marked.map((stage) =>
        element(
          'li',
          { 'data-stage': stage },
          element('span', { class: `feather-dot is-stage-${stage}`, 'aria-hidden': 'true' }),
          element('span', {}, STAGES[stage]),
        ),
      ),
    ),
    element(
      'p',
      { class: 'feather-key-caption' },
      'Prum’s stages of feather growth',
      ...citations(['prum1999', 'prumBrush2002']),
    ),
  );
}

/** The two readings' key: drawn alike, neither preferred. */
export function originKey(): HTMLElement {
  return element(
    'ul',
    { class: 'feather-origin-key', 'aria-label': 'Where feathers began' },
    element(
      'li',
      {},
      element('span', { class: 'feather-origin-swatch is-one', 'aria-hidden': 'true' }),
      'One origin at the root',
    ),
    element(
      'li',
      {},
      element('span', { class: 'feather-origin-swatch is-several', 'aria-hidden': 'true' }),
      'Separate origins on each branch',
    ),
  );
}

/** Where feathers began, as argued, each claim with its papers. */
export function originClaims(): HTMLElement {
  return element(
    'section',
    { class: 'feather-origins', 'aria-labelledby': 'feather-origins-title' },
    element('h3', { id: 'feather-origins-title' }, 'Where feathers began, both ways'),
    element(
      'ul',
      { 'data-testid': 'feather-origins' },
      ...ORIGINS.map((claim) => element('li', {}, claim.text, ...citations(claim.sources))),
    ),
  );
}

/** The story's notes, each folded under its title. */
export function storyNotes(): HTMLElement {
  return element(
    'section',
    { class: 'feather-notes', 'aria-label': 'Notes' },
    ...STORY_NOTES.map((note) =>
      element(
        'details',
        { 'data-note': note.id },
        element('summary', {}, note.title),
        ...note.claims.map(claimParagraph),
      ),
    ),
  );
}

/** The story's last line (#1575): it goes on in today's birds, whose lineage `follow` opens. */
export function birdsHandOver(follow: () => void): HTMLElement {
  const button = element(
    'button',
    { type: 'button', class: 'feather-handover-button', 'data-testid': 'feather-birds' },
    'follow their lineage',
  );
  button.addEventListener('click', follow);
  return element(
    'p',
    { class: 'feather-handover' },
    'The story goes on in today’s birds: ',
    button,
  );
}
