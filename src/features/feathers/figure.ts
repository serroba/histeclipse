/**
 * "How feathers evolved" (#1575), in deep time's bar while the feathered animals are on: a key
 * to Prum's stages, drawn as the feathers look and coloured as the globe's marks; the finds on a
 * simplified tree through time, the moment shown marked, each a button to open its card; where
 * feathers began, one origin or several, drawn alike and said with their papers; and the story's
 * notes, each folded; and a last line handing over to the living birds' story. It sits above the slider, as Temperature's chart does (#434), and scrolls
 * inside itself so the bar never grows over the globe. The tree is `figureDrawing.ts`, the words
 * `figureText.ts`.
 */

import { element } from '../../ui/dom';
import { treeDrawing } from './figureDrawing';
import { birdsHandOver, originClaims, originKey, stageKey, storyNotes } from './figureText';
import './feathers.css';
import './figure.css';

/** What the figure shows: the moment, and when each find lived once their ages are in. */
interface FeatherFigureView {
  readonly ma: number;
  /** Each find's age, Ma, by its id; empty while loading. */
  readonly ages: ReadonlyMap<string, number>;
}

export interface FeatherFigure {
  readonly root: HTMLElement;
  /** Show it for a view, or hide it. */
  update(view: FeatherFigureView | null): void;
}

/** The figure, made once into `slot`; `pick` opens a find's card, `birds` the living birds' story. */
export function createFeatherFigure(
  slot: HTMLElement,
  pick: (id: string) => void,
  birds: () => void,
): FeatherFigure {
  const tree = treeDrawing(pick);
  const body = element(
    'div',
    {
      class: 'feather-figure-body',
      // It scrolls inside the bar: reachable by keyboard to scroll.
      tabindex: '0',
      role: 'region',
      'aria-label': 'How feathers evolved',
    },
    stageKey(),
    element(
      'section',
      { class: 'feather-tree', 'aria-label': 'Tree through time' },
      tree.root,
      originKey(),
      element(
        'p',
        { class: 'feather-tree-note' },
        'A simplified tree: branches as the finds’ papers place them.',
      ),
    ),
    originClaims(),
    storyNotes(),
    birdsHandOver(birds),
  );
  const root = element(
    'figure',
    {
      class: 'feather-figure',
      'aria-labelledby': 'feather-figure-title',
      'data-testid': 'feather-figure',
      hidden: '',
    },
    element('figcaption', { id: 'feather-figure-title' }, 'How feathers evolved'),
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
    },
  };
}
