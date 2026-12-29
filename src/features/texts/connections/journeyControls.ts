import { element } from '../../../ui/dom';
import { button } from './stage';
import './journeyControls.css';

/** Preserve keyboard focus as a reader steps through the path. */
export function journeyControls(
  bar: HTMLElement,
  toggle: () => void,
  step: (delta: number) => void,
  explore: () => void,
): {
  playing: (running: boolean) => void;
  show: (position: number, total: number) => void;
  hide: () => void;
} {
  const play = button('Play journey', toggle);
  const before = button(
    'Previous step',
    () => {
      step(-1);
    },
    '‹',
  );
  const after = button(
    'Next step',
    () => {
      step(1);
    },
    '›',
  );
  const count = element('span');
  const here = button('Explore here', explore);
  return {
    playing(running) {
      const label = running ? 'Pause' : 'Play journey';
      play.setAttribute('aria-label', label);
      play.title = play.textContent = label;
    },
    show(position, total) {
      if (!bar.contains(play)) bar.replaceChildren(play, before, count, after, here);
      before.disabled = position === 0;
      after.disabled = position === total - 1;
      count.textContent = String(position + 1) + ' / ' + String(total);
    },
    hide() {
      bar.replaceChildren();
    },
  };
}

/** On phones a path has one clock. Keep the other views within reach under Tools. */
export function readingLayout(
  dialog: HTMLDialogElement,
  header: HTMLElement,
  meta: HTMLElement,
  side: HTMLElement,
  pause: () => void,
): (onPath: boolean, expanded?: boolean) => void {
  side.addEventListener('click', (e) => {
    if (e.target instanceof Element && e.target.closest('summary, a')) pause();
  });
  const tools = button(
    'Path tools',
    () => {
      pause();
      const open = dialog.toggleAttribute('data-tools');
      tools.setAttribute('aria-expanded', String(open));
      if (open) resize(false);
    },
    'Tools',
  );
  tools.className = 'cx-path-tools';
  tools.setAttribute('aria-expanded', 'false');
  header.insertBefore(tools, header.lastChild);
  const expand = button('Expand details', () => {
    pause();
    resize(!dialog.hasAttribute('data-reading'));
    hideTools();
  });
  expand.className = 'cx-expand';
  function resize(open: boolean) {
    dialog.toggleAttribute('data-reading', open);
    const label = open ? 'Collapse details' : 'Expand details';
    expand.setAttribute('aria-expanded', String(open));
    expand.setAttribute('aria-label', label);
    expand.title = label;
    expand.textContent = open ? 'Collapse ↓' : 'Expand ↑';
  }
  function hideTools() {
    dialog.removeAttribute('data-tools');
    tools.setAttribute('aria-expanded', 'false');
  }
  resize(false);
  dialog.append(element('div', { class: 'cx-inspector' }, meta, expand, side));
  return (onPath, expanded) => {
    if (dialog.hasAttribute('data-path') !== onPath) {
      hideTools();
      resize(false);
      dialog.toggleAttribute('data-path', onPath);
    }
    if (expanded !== undefined) {
      hideTools();
      resize(expanded);
    }
  };
}
