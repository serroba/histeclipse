/**
 * A deep-time story's figure in deep time's bar (#1575, #1599): "How feathers evolved", "How
 * flowers arose". Its scaffolding is shared: a caption; a body that scrolls inside itself, so the
 * bar never grows over the globe, holding a key, the tree through time (`storyTreeDrawing.ts`)
 * with a note under it, then what the story says beside it: claims with their papers linked, and
 * its notes, each folded. A study a claim names links where it is named (`citedText`, #1625). It sits above the slider, as Temperature's chart does (#434).
 */

import { SOURCES, type SourceId } from '../sources/registry';
import { citedText } from './citedText';
import { element } from './dom';
import type { StoryClaim } from './storyFinds';
import type { TreeDrawing } from './storyTreeDrawing';
import './storyFigure.css';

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
export function citations(ids: readonly SourceId[]): (Node | string)[] {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return [];
  return [
    ' ',
    element(
      'span',
      { class: 'finds-cites' },
      '(',
      ...unique.flatMap((id, index) => [...(index === 0 ? [] : ['; ']), sourceLink(id)]),
      ')',
    ),
  ];
}

/** An entry of a key: what marks it, and what it means. */
export interface KeyEntry {
  /** Its data attribute, as `['data-stage', 'IV']`. */
  readonly data: readonly [string, string];
  readonly mark: Node;
  readonly label: string;
}

/** A key: each entry's mark and words, and a caption under it if any. */
export function figureKey(
  testId: string,
  entries: readonly KeyEntry[],
  caption?: HTMLElement,
): HTMLElement {
  return element(
    'section',
    { class: 'finds-key', 'aria-label': 'Key' },
    element(
      'ul',
      { class: 'finds-key-list', 'data-testid': testId },
      ...entries.map(({ data, mark, label }) =>
        element('li', { [data[0]]: data[1] }, mark, element('span', {}, label)),
      ),
    ),
    ...(caption === undefined ? [] : [caption]),
  );
}

/** A key's dot, as the tree's and the globe's marks: its own classes give its colour. */
export function keyDot(classes: string): HTMLElement {
  return element('span', { class: `finds-dot ${classes}`, 'aria-hidden': 'true' });
}

/** Claims as a titled list, each with its papers linked. */
export function claimList(
  id: string,
  title: string,
  testId: string,
  claims: readonly StoryClaim[],
): HTMLElement {
  return element(
    'section',
    { class: 'finds-claims', 'aria-labelledby': id },
    element('h3', { id }, title),
    element(
      'ul',
      { 'data-testid': testId },
      ...claims.map((claim) =>
        element('li', {}, ...citedText(claim.text), ...citations(claim.sources)),
      ),
    ),
  );
}

/** A story's note: its title, and its claims. */
export interface FigureNote {
  readonly id: string;
  readonly title: string;
  readonly claims: readonly StoryClaim[];
}

/** The story's notes, each folded under its title, its claims' papers linked. */
export function figureNotes(notes: readonly FigureNote[]): HTMLElement {
  return element(
    'section',
    { class: 'finds-notes', 'aria-label': 'Notes' },
    ...notes.map((note) =>
      element(
        'details',
        { 'data-note': note.id },
        element('summary', {}, note.title),
        ...note.claims.map((claim) =>
          element('p', {}, ...citedText(claim.text), ...citations(claim.sources)),
        ),
      ),
    ),
  );
}

/** What the figure shows: the moment, and when each find lived once their ages are in. */
interface StoryFigureView {
  readonly ma: number;
  /** Each find's age, Ma, by its id; empty while loading. */
  readonly ages: ReadonlyMap<string, number>;
  /** What the globe marks at the moment: how many finds, the one, none, or that they load. */
  readonly said?: string;
}

export interface StoryFigure {
  readonly root: HTMLElement;
  /** Show it for a view, or hide it. */
  update(view: StoryFigureView | null): void;
}

export interface StoryFigureOptions {
  /** Its own name, for its classes and test ids: "feather" makes `feather-figure`. */
  readonly name: string;
  readonly title: string;
  readonly key: HTMLElement;
  readonly tree: TreeDrawing;
  /** What goes under the tree before its note, such as a key to what it draws over the axis. */
  readonly underTree: readonly Node[];
  readonly treeNote: string;
  /** What follows the tree: claims, notes, a last line. */
  readonly after: readonly Node[];
}

/** The figure, made once into `slot`, hidden until shown. */
export function createStoryFigure(slot: HTMLElement, options: StoryFigureOptions): StoryFigure {
  const { name, title, tree } = options;
  const said = element('p', { class: 'finds-said', hidden: '' });
  const body = element(
    'div',
    {
      class: 'finds-figure-body',
      // It scrolls inside the bar: reachable by keyboard to scroll.
      tabindex: '0',
      role: 'region',
      'aria-label': title,
    },
    said,
    options.key,
    element(
      'section',
      { class: 'finds-tree', 'aria-label': 'Tree through time' },
      tree.root,
      ...options.underTree,
      element('p', { class: 'finds-tree-note' }, options.treeNote),
    ),
    ...options.after,
  );
  const root = element(
    'figure',
    {
      class: `finds-figure ${name}-figure`,
      'aria-labelledby': `${name}-figure-title`,
      'data-testid': `${name}-figure`,
      hidden: '',
    },
    element('figcaption', { id: `${name}-figure-title` }, title),
    body,
  );
  slot.append(root);
  let shownAges: ReadonlyMap<string, number> | null = null;
  tree.dots(new Map());

  return {
    root,
    update(view) {
      root.hidden = view === null;
      if (view === null) return;
      if (view.ages !== shownAges) {
        shownAges = view.ages;
        tree.dots(view.ages);
      }
      tree.cursor(view.ma);
      const now = view.said ?? '';
      if (said.textContent !== now) said.textContent = now;
      said.hidden = now === '';
    },
  };
}
