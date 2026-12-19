import { COSMOS_START, GALAXY_VIEW, isGalaxyView } from '../../state/slices/display';
import { serializeViewState } from '../../state/url';
import type { ViewState } from '../../state/viewState';
import { element } from '../../ui/dom';
import { copyFrom } from '../../ui/whySources';
import type { MountedPart, PartContext } from '../part';

type Context = Pick<PartContext, 'store' | 'fetchJson'>;
export interface Position {
  cosmos: string;
  ageGyr: number | null;
  cosmicScale: ViewState['cosmicScale'];
}
interface Viewer {
  render: (id: string, age: number | null, mode: ViewState['cosmicScale']) => void;
  snapshot: () => Position;
  dispose: () => void;
}

function frame(
  store: Context['store'],
  snapshot: () => ReturnType<Viewer['snapshot']> | undefined,
) {
  const host = element('div', { class: 'cosmos-host' });
  const close = element('button', { type: 'button' }, 'Close');
  const copy = element('button', { type: 'button' }, 'Copy link');
  const title = element('h2');
  const dialog = element(
    'dialog',
    { class: 'cosmos', 'aria-label': 'Cosmic expansion' },
    element('header', {}, title, copy, close),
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
  function loading() {
    const label = 'Cosmic expansion';
    title.textContent = label;
    dialog.setAttribute('aria-label', label);
    host.textContent = 'Loading ' + label.toLowerCase() + '…';
  }
  function failure(reload: () => Promise<void>) {
    const retry = element('button', { type: 'button' }, 'Try again');
    retry.onclick = () => {
      void reload();
    };
    const message = 'Could not open cosmic expansion.';
    host.replaceChildren(element('p', { role: 'alert' }, message), retry);
  }
  return { dialog, host, loading, failure };
}

/** Draw only on entry and navigation. The clock has already drawn its own changes. */
export function mountCosmos(
  { store, fetchJson }: Context,
  stop: () => void,
): MountedPart & { open: (source?: 'desi') => void } {
  let viewer: Viewer | undefined;
  const { dialog, host, loading, failure } = frame(store, () => viewer?.snapshot());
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
    loading();
    const choose = (position: Position) => {
      if (visit !== generation) return;
      last = position;
      store.set((state) => ({ ...state, ...position }));
    };
    try {
      const module = await import('./expansion');
      if (visit !== generation) return;
      viewer = module.createExpansion(host, fetchJson, choose);
      draw(store.get());
    } catch {
      if (visit !== generation) return;
      viewer?.dispose();
      viewer = undefined;
      last = undefined;
      failure(load);
    }
  }
  return {
    open(source) {
      if (source) stop();
      store.set((state) =>
        source
          ? { ...state, ...COSMOS_START, cosmos: source, ...GALAXY_VIEW }
          : { ...state, ...COSMOS_START },
      );
    },
    elements: [dialog],
    watches: (state) => [state.cosmos, state.ageGyr, state.cosmicScale],
    render(state) {
      if (state.cosmos === null || isGalaxyView(state.cosmos)) {
        generation++;
        viewer?.dispose();
        viewer = undefined;
        last = undefined;
        if (dialog.open) dialog.close();
        host.replaceChildren();
        return;
      }
      if (dialog.open) {
        draw(state);
        return;
      }
      stop();
      dialog.showModal();
      void load();
    },
  };
}
