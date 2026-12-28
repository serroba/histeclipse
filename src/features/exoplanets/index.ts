import { loadNearbyStars } from '../../data/nearbyStars';
import { element } from '../../ui/dom';
import { mountTermTips } from '../../ui/terms';
import type { PartContext, MountedPart } from '../part';
import { arrival } from './arrival';
import type { Viewer } from './viewer';
import './systems.css';

/** The catalogue and WebGL stage load only on the first visit. */
export function mountExoplanets({
  store,
  base,
  fetchJson,
}: Pick<PartContext, 'store' | 'base' | 'fetchJson'>): MountedPart & { open: () => void } {
  const stage = element('dialog', { class: 'exo-stage', 'aria-label': 'Exoplanets' });
  const exit = element('button', { type: 'button', class: 'exo-exit' }, '← Solar System');
  const host = element('div', { class: 'exo-content' });
  stage.append(exit, host, mountTermTips(stage));
  const choose = (exo: string | null) => {
    store.set((state) => ({ ...state, exo }));
  };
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
  let landing: ReturnType<typeof arrival> | undefined;
  return {
    open() {
      choose('7599');
    },
    elements: [stage],
    watches: (state) => [state.exo, state.time],
    render(state) {
      if (state.exo === null) {
        if (!stage.open) return;
        generation++;
        landing?.finish();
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
      const outside = state.camera.distance > 7e8 ? 'Nearby stars' : 'Solar System';
      exit.textContent = `← ${outside}`;
      landing = arrival(stage);
      stage.showModal();
      const visit = ++generation;
      host.textContent = 'Loading planetary systems…';
      void Promise.all([
        import('./viewer'),
        loadNearbyStars(base + 'data/nearby-stars.json', fetchJson),
      ])
        .then(([{ createViewer }, stars]) => {
          if (visit !== generation) return;
          viewer = createViewer(host, choose, stars, outside);
          viewer.render(store.get());
          landing?.reveal();
        })
        .catch(() => {
          if (visit !== generation) return;
          landing?.finish();
          host.textContent =
            'Could not open planetary systems. Check WebGL and your connection, then try again.';
        });
    },
  };
}
