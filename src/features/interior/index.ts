import type { InteriorView } from '../../state/slices/sheets';
import { element } from '../../ui/dom';
import type { MountedPart, PartContext } from '../part';
import type { Viewer } from './viewer';
import type { Globe } from '../../globe/globe';
import { enterAtSurface } from './surfaceZoom';
import './interior.css';
import './header.css';

function layout() {
  const exit = element(
    'button',
    {
      type: 'button',
      class: 'inside-exit',
      'aria-label': 'Exit interior',
      title: 'Exit interior (Esc)',
    },
    '×',
  );
  const host = element('div', { class: 'inside-content' });
  const palette = element('div', {
    class: 'inside-palette',
    role: 'group',
    'aria-label': 'Lighting',
  });
  const dialog = element(
    'dialog',
    { class: 'inside', 'aria-label': 'Inside Earth' },
    element(
      'header',
      {},
      palette,
      element('span', {}, 'Present-day model', element('span', {}, 'Zoom out to exit')),
      exit,
    ),
    host,
  );
  return { exit, host, palette, dialog };
}

/** A separate camera over the preserved surface view. Stop the clocks before loading 3D. */
export function mountInterior(
  { base, store }: Pick<PartContext, 'base' | 'store'>,
  pause: () => void,
): MountedPart & {
  readonly open: () => void;
  connect(globe: Pick<Globe, 'canvas' | 'tileLimits'>): void;
} {
  const { exit, host, palette, dialog } = layout();
  function choose(interior: InteriorView | null) {
    store.set((s) => ({ ...s, interior }));
  }
  exit.addEventListener('click', () => {
    choose(null);
  });
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    choose(null);
  });
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (!event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.altKey)
      viewer?.key(event.key);
  });
  let viewer: Viewer | undefined;
  let visit = 0;
  return {
    elements: [dialog],
    connect(globe) {
      enterAtSurface(
        globe,
        () => store.get(),
        () => {
          choose('whole');
        },
      );
    },
    open: () => {
      choose('whole');
    },
    watches: (s) => [s.interior],
    render({ interior }) {
      if (interior === null) {
        if (!dialog.open) return;
        visit++;
        viewer?.dispose();
        viewer = undefined;
        dialog.close();
        host.replaceChildren();
        palette.replaceChildren();
      } else if (dialog.open) {
        viewer?.show(interior);
      } else {
        pause();
        const token = ++visit;
        host.textContent = 'Loading the cutaway…';
        dialog.showModal();
        void import('./viewer')
          .then(({ createViewer }) => {
            const current = store.get().interior;
            if (token !== visit || current === null) return;
            viewer = createViewer(host, palette, base, choose);
            viewer.show(current);
          })
          .catch(() => {
            if (token === visit)
              host.textContent =
                'Could not load the cutaway. Check your connection and reopen Inside Earth.';
          });
      }
    },
  };
}
