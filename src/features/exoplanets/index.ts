import { loadNearbyStars } from '../../data/nearbyStars';
import { element } from '../../ui/dom';
import { uiIcon } from '../../ui/icons';
import type { PartContext, MountedPart } from '../part';
import type { Viewer } from './viewer';
import './systems.css';

/** The catalogue and WebGL stage load only on the first visit. */
export function mountExoplanets({
  store,
  base,
  fetchJson,
}: PartContext): MountedPart & { button: HTMLButtonElement } {
  const button = element(
    'button',
    {
      type: 'button',
      class: 'search-open exo-open',
      title: 'Explore exoplanets',
      'aria-label': 'Exoplanets',
    },
    uiIcon('orbit', 16),
    element('span', { class: 'icon-label' }, 'Exoplanets'),
  );
  const stage = element('dialog', { class: 'exo-stage', 'aria-label': 'Exoplanets' });
  const exit = element('button', { type: 'button', class: 'exo-exit' }, '← Solar System');
  const host = element('div', { class: 'exo-content' });
  stage.append(exit, host);
  const choose = (exo: string | null) => {
    store.set((state) => ({ ...state, exo }));
  };
  button.addEventListener('click', () => {
    choose('7599');
  });
  exit.addEventListener('click', () => {
    choose(null);
  });
  stage.addEventListener('cancel', (event) => {
    event.preventDefault();
    choose(null);
  });
  stage.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });
  let viewer: Viewer | undefined;
  let generation = 0;
  return {
    button,
    elements: [stage],
    watches: (state) => [state.exo, state.time],
    render(state) {
      if (state.exo === null) {
        if (!stage.open) return;
        generation++;
        viewer?.dispose();
        viewer = undefined;
        stage.close();
        host.replaceChildren();
        return;
      }
      if (stage.open) {
        viewer?.render(state);
        return;
      }
      stage.showModal();
      const visit = ++generation;
      host.textContent = 'Loading planetary systems…';
      void Promise.all([
        import('./viewer'),
        loadNearbyStars(base + 'data/nearby-stars.json', fetchJson),
      ])
        .then(([{ createViewer }, stars]) => {
          if (visit !== generation) return;
          viewer = createViewer(host, choose, stars);
          viewer.render(store.get());
        })
        .catch(() => {
          if (visit === generation)
            host.textContent =
              'Could not open planetary systems. Check WebGL and your connection, then try again.';
        });
    },
  };
}
