/**
 * Full view (#451): the panels hidden for a clear view. Show controls, Escape, or a tap on open
 * sky or empty space brings them back. A tap on open sky clears them too, as does one on the
 * globe or the space around it in deep time; in historical time a tap on the globe picks a
 * place.
 */

import { element } from '../../ui/dom';
import { uiIcon } from '../../ui/icons';
import './panels.css';

export interface Panels {
  /** The HUD's Full view button. */
  readonly fullView: HTMLElement;
  /** The button that brings them back. */
  readonly showControls: HTMLElement;
  readonly toggle: () => void;
  readonly show: () => void;
}

export function createPanels(root: HTMLElement): Panels {
  const fullView = element(
    'button',
    {
      type: 'button',
      class: 'full-view',
      'aria-label': 'Hide the panels for a full view',
      title: 'Full view',
    },
    uiIcon('fullView', 16),
    element('span', { class: 'icon-label' }, 'Full view'),
  );
  const showControls = element(
    'button',
    { type: 'button', class: 'show-controls' },
    'Show controls',
  );
  // Back from the full view, the focus returns to its button, or to the ⋯ it folds behind on a
  // phone (#1619).
  function focusFullView(): void {
    fullView.focus();
    if (document.activeElement === fullView) return;
    fullView.closest('.tool-menu')?.querySelector<HTMLElement>('.tool-menu-toggle')?.focus();
  }
  function toggle(): void {
    const hidden = root.dataset['panels'] !== 'hidden';
    root.dataset['panels'] = hidden ? 'hidden' : 'shown';
    if (hidden) showControls.focus();
    else focusFullView();
  }
  fullView.addEventListener('click', toggle);
  showControls.addEventListener('click', toggle);
  return {
    fullView,
    showControls,
    toggle,
    show() {
      if (root.dataset['panels'] === 'hidden') toggle();
    },
  };
}
