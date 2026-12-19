import { COSMOS_START } from '../../state/slices/display';
import { serializeViewState } from '../../state/url';
import type { ViewState } from '../../state/viewState';
import { element } from '../../ui/dom';
import { copyFrom } from '../../ui/whySources';
import type { MountedPart, PartContext } from '../part';
import type { createExpansion } from './expansion';

type Context = Pick<PartContext, 'store' | 'fetchJson'>;
type Viewer = ReturnType<typeof createExpansion>;

function frame(
  store: Context['store'],
  snapshot: () => ReturnType<Viewer['snapshot']> | undefined,
) {
  const host = element('div', { class: 'cosmos-host' });
  const close = element('button', { type: 'button' }, 'Close');
  const copy = element('button', { type: 'button' }, 'Copy link');
  const dialog = element(
    'dialog',
    { class: 'cosmos', 'aria-label': 'Cosmic expansion' },
    element('header', {}, element('h2', {}, 'Cosmic expansion'), copy, close),
    host,
  );
  const leave = () => {
    store.set((state) => ({ ...state, cosmos: null, ageGyr: null, cosmicScale: 'physical' }));
  };
  close.addEventListener('click', leave);
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    leave();
  });
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });
  copy.addEventListener('click', () => {
    // The address bar may still be waiting for the next throttled update.
    const link = new URL(window.location.href);
    link.search = serializeViewState({ ...store.get(), ...snapshot() });
    if ('clipboard' in navigator) copyFrom(copy, link.href);
    else copy.textContent = 'Copy the address bar';
  });
  return { dialog, host };
}

/** Draw only on entry and navigation. The clock has already drawn its own changes. */
export function mountCosmos(
  { store, fetchJson }: Context,
  stop: () => void,
): MountedPart & { open: () => void } {
  let viewer: Viewer | undefined;
  const { dialog, host } = frame(store, () => viewer?.snapshot());
  let generation = 0;
  let last: Pick<ViewState, 'cosmos' | 'ageGyr' | 'cosmicScale'> | undefined;
  function draw({ cosmos, ageGyr, cosmicScale }: ViewState) {
    if (
      !viewer ||
      cosmos === null ||
      (last?.cosmos === cosmos && last.ageGyr === ageGyr && last.cosmicScale === cosmicScale)
    )
      return;
    last = { cosmos, ageGyr, cosmicScale };
    viewer.render(cosmos, ageGyr, cosmicScale);
  }
  async function load() {
    const visit = ++generation;
    host.textContent = 'Loading cosmic expansion…';
    try {
      const module = await import('./expansion');
      if (visit !== generation) return;
      host.replaceChildren();
      viewer = module.createExpansion(host, fetchJson, (position) => {
        if (visit !== generation) return;
        last = position;
        store.set((state) => ({ ...state, ...position }));
      });
      draw(store.get());
    } catch {
      if (visit !== generation) return;
      viewer?.dispose();
      viewer = undefined;
      last = undefined;
      const retry = element('button', { type: 'button' }, 'Try again');
      retry.addEventListener('click', () => {
        void load();
      });
      host.replaceChildren(
        element('p', { role: 'alert' }, 'Could not open cosmic expansion.'),
        retry,
      );
    }
  }
  return {
    open() {
      store.set((state) => ({ ...state, ...COSMOS_START }));
    },
    elements: [dialog],
    watches: (state) => [state.cosmos, state.ageGyr, state.cosmicScale],
    render(state) {
      if (state.cosmos === null) {
        if (!dialog.open) return;
        generation++;
        viewer?.dispose();
        viewer = undefined;
        last = undefined;
        dialog.close();
        host.replaceChildren();
      } else if (dialog.open) draw(state);
      else {
        stop();
        dialog.showModal();
        void load();
      }
    },
  };
}
