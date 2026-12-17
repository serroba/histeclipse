/** Keep the full map and its geography out of the initial download. */
import type { Store } from '../state/store';
import type { Layer, ViewState } from '../state/viewState';
import type { Earth } from './earth';

import { element } from '../ui/dom';
import type { RecordPin } from './world';
import type { MapSheet, Clock } from './sheet';
import './button.css';

export interface Atlas {
  offer(layer: Layer, read: (() => RecordPin[]) | null): void;
  select(id: string): void;
}

export function mountAtlas(
  store: Store<ViewState>,
  time: Clock & { bar: HTMLElement },
  globe: Earth,
  base: string,
): Atlas {
  const button = element(
    'button',
    {
      type: 'button',
      class: 'atlas-open',
      'aria-haspopup': 'dialog',
      'aria-label': 'Explore fossils in 2D and 3D',
      hidden: '',
    },
    '2D / 3D',
  );
  time.bar.querySelector('.deep-controls')?.append(button);
  const sources = new Map<Layer, () => RecordPin[]>();
  let sheet: MapSheet | undefined;
  let selected: string | null = null;
  let waiting = false;
  function refresh(): void {
    waiting = false;
    const state = store.get();
    button.hidden = state.ma === null || state.mode !== 'globe' || sources.size === 0;
    if (button.hidden && sheet?.dialog.open === true) sheet.dialog.close();
    if (sheet?.dialog.open === true && state.ma !== null) {
      sheet.render(
        state,
        [...sources.values()].flatMap((read) => read()),
        selected,
      );
    }
  }
  function schedule(): void {
    if (waiting) return;
    waiting = true;
    queueMicrotask(refresh);
  }
  button.addEventListener('click', () => {
    button.disabled = true;
    import('./sheet').then(
      ({ createMapSheet }) => {
        button.disabled = false;
        if (button.hasAttribute('hidden')) return;
        sheet ??= createMapSheet(base, time, store, globe, (id) => {
          selected = id;
        });
        if (!sheet.dialog.isConnected) document.body.append(sheet.dialog);
        button.focus({ preventScroll: true });
        sheet.dialog.showModal();
        refresh();
        sheet.start();
      },
      () => {
        button.disabled = false;
        button.textContent = 'Retry explorer';
      },
    );
  });
  return {
    offer(layer, read) {
      if (read === null) sources.delete(layer);
      else sources.set(layer, read);
      schedule();
    },
    select(id) {
      selected = id;
      if (sheet?.dialog.open === true) schedule();
    },
  };
}
