import { COSMOS_START } from '../../state/slices/display';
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
export interface Viewer {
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
  function loading(survey: boolean) {
    const label = survey ? 'The cosmic web' : 'Cosmic expansion';
    title.textContent = label;
    dialog.setAttribute('aria-label', label);
    host.classList.toggle('survey-host', survey);
    host.textContent = 'Loading ' + label.toLowerCase() + '…';
  }
  function failure(survey: boolean, reload: () => Promise<void>) {
    const retry = element('button', { type: 'button' }, 'Try again');
    retry.onclick = () => {
      void reload();
    };
    const message = survey ? 'The DESI survey is unavailable.' : 'Could not open cosmic expansion.';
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
  let survey = false;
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
    loading(survey);
    const choose = (position: Position) => {
      if (visit !== generation) return;
      last = position;
      store.set((state) => ({ ...state, ...position }));
    };
    try {
      if (survey) {
        const module = await import('./survey');
        if (visit !== generation) return;
        const data = await module.loadSurvey(fetchJson);
        if (visit !== generation) return;
        viewer = module.createSurvey(host, data, choose);
      } else {
        const module = await import('./expansion');
        if (visit !== generation) return;
        viewer = module.createExpansion(host, fetchJson, choose);
      }
      draw(store.get());
    } catch {
      if (visit !== generation) return;
      viewer?.dispose();
      viewer = undefined;
      last = undefined;
      failure(survey, load);
    }
  }
  return {
    open(source) {
      const cosmos = source ?? COSMOS_START.cosmos;
      store.set((state) => ({ ...state, ...COSMOS_START, cosmos }));
    },
    elements: [dialog],
    watches: (state) => [state.cosmos, state.ageGyr, state.cosmicScale],
    render(state) {
      const next = state.cosmos === 'desi' || state.cosmos?.startsWith('desi-') === true;
      if (state.cosmos === null || next !== survey) {
        generation++;
        viewer?.dispose();
        viewer = undefined;
        last = undefined;
        if (state.cosmos === null && dialog.open) dialog.close();
        host.replaceChildren();
        if (state.cosmos === null) return;
      } else if (dialog.open) {
        draw(state);
        return;
      }
      survey = next;
      if (!dialog.open) {
        stop();
        dialog.showModal();
      }
      void load();
    },
  };
}
