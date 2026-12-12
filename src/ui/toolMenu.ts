/**
 * The header's ⋯ (#1619): the tools a phone has no room for in the header's row (Animals,
 * Boundaries, Full view), each with its word, behind one button (`foldAway`). Where the header
 * has room, toolMenu.css draws its tools in the row and leaves the button out.
 */

import { element } from './dom';
import { foldAway } from './foldAway';
import { uiIcon } from './icons';
import './toolMenu.css';

let made = 0;

/** The ⋯ and the tools behind it. */
export function createToolMenu(tools: readonly Node[]): HTMLElement {
  made += 1;
  const id = `tool-menu-${String(made)}`;
  const toggle = element(
    'button',
    {
      type: 'button',
      class: 'tool-menu-toggle',
      'aria-controls': id,
      'aria-label': 'More tools',
      title: 'More tools',
    },
    uiIcon('more'),
  );
  const root = element(
    'div',
    { class: 'tool-menu' },
    toggle,
    element('div', { class: 'tool-menu-list', id }, ...tools),
  );
  foldAway(root, toggle);
  return root;
}
