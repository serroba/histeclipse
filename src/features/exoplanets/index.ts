import { loadStarNames } from '../../data/starNames';
import { loadNearbyStars } from '../../data/nearbyStars';
import { element } from '../../ui/dom';
import { mountTermTips } from '../../ui/terms';
import type { PartContext, MountedPart } from '../part';
import { arrival } from './arrival';
import type { ViewState } from '../../state/viewState';
import type { Viewer } from './viewer';
import './systems.css';

function wayBack(state: ViewState) {
  if (state.mode === 'sky') return 'Sky';
  return state.camera.distance > 7e8 ? 'Nearby stars' : 'Solar System';
}

/** The catalogue and WebGL stage load only on the first visit. */
export function mountExoplanets({
  store,
  base,
  fetchJson,
}: Pick<PartContext, 'store' | 'base' | 'fetchJson'>): MountedPart & { open: () => void } {
  const stage = element('dialog', { class: 'exo-stage', 'aria-label': 'Exoplanets' });
  const exit = element('button', { type: 'button', class: 'exo-exit' }, '← Solar System');
  const host = element('div', { class: 'exo-content' });
  // The window waits in the page unopened, where the page has a note of its own: this one comes in
  // with a visit and leaves with it.
  const tips = mountTermTips(stage);
  stage.append(exit, host);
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
        tips.remove();
        host.replaceChildren();
        return;
      }
      if (stage.open) {
        viewer?.render(state);
        return;
      }
      const outside = wayBack(state);
      exit.textContent = outside === 'Sky' ? '← Back to the sky' : `← ${outside}`;
      landing = arrival(stage);
      stage.append(tips);
      stage.showModal();
      const visit = ++generation;
      host.textContent = 'Loading planetary systems…';
      void Promise.all([
        import('./viewer'),
        loadNearbyStars(base + 'data/nearby-stars.json', fetchJson),
        state.mode === 'sky'
          ? loadStarNames(base + 'data/star-names.json', fetchJson).catch(() => null)
          : null,
      ])
        .then(([{ createViewer }, stars, names]) => {
          if (visit !== generation) return;
          const aliases = new Map(names?.stars.map(([, hip, name]) => [hip, name]));
          viewer = createViewer(host, choose, stars, outside, aliases);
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
