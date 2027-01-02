import { loadFigureDepths } from '../../data/figureDepths';
import { loadStarNames, namedStars } from '../../data/starNames';
import { loadNearbyStars } from '../../data/nearbyStars';
import { keepAsking } from '../../ui/closeStep';
import { element } from '../../ui/dom';
import { mountTermTips } from '../../ui/terms';
import type { PartContext, MountedPart } from '../part';
import { arrival, recede } from './arrival';
import type { ViewState } from '../../state/viewState';
import type { Viewer } from './viewer';
import './systems.css';

function bindExit(stage: HTMLDialogElement, exit: HTMLButtonElement, choose: (key: null) => void) {
  const leave = (event: Event) => {
    event.preventDefault();
    choose(null);
  };
  exit.addEventListener('click', leave);
  stage.addEventListener('cancel', leave);
  stage.addEventListener('keydown', (event) => {
    event.stopPropagation();
  });
}

function wayBack(state: ViewState) {
  if (state.mode === 'sky') return 'Sky';
  if (state.constellation !== null) return 'Constellation';
  return state.camera.distance > 7e8 ? 'Nearby stars' : 'Solar System';
}

function systemWindow(store: PartContext['store']) {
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
  bindExit(stage, exit, choose);
  function clear() {
    stage.close();
    tips.remove();
    host.replaceChildren();
  }
  return { stage, host, exit, tips, choose, clear };
}

/** The catalogue and WebGL stage load only on the first visit. */
export function mountExoplanets({
  store,
  base,
  fetchJson,
}: Pick<PartContext, 'store' | 'base' | 'fetchJson'>): MountedPart & { open: () => void } {
  const { stage, host, exit, tips, choose, clear } = systemWindow(store);
  let interrupt: (() => void) | undefined;
  let viewer: Viewer | undefined;
  let generation = 0;
  let departure: string;
  let landing: ReturnType<typeof arrival> | undefined;
  function close() {
    interrupt = undefined;
    landing?.track?.returnToFigure(viewer?.departure());
    landing?.finish();
    viewer?.dispose();
    viewer = undefined;
    clear();
  }
  return {
    open() {
      choose('7599');
    },
    elements: [stage],
    watches: (state) => [state.exo, state.time],
    render(state) {
      if (state.exo === null) {
        if (!stage.open || interrupt) return;
        generation++;
        if (landing?.track && state.constellation !== null && viewer && !viewer.departure())
          interrupt = recede(stage, close);
        else close();
        return;
      }
      interrupt?.();
      interrupt = undefined;
      if (stage.open) {
        if (departure !== state.exo) landing?.finish();
        viewer?.render(state);
        return;
      }
      departure = state.exo;
      const outside = wayBack(state);
      exit.textContent = outside === 'Sky' ? '← Back to the sky' : `← ${outside}`;
      landing = arrival(stage);
      stage.append(tips);
      stage.showModal();
      keepAsking(stage);
      const visit = ++generation;
      host.textContent = 'Loading planetary systems…';
      void Promise.all([
        import('./viewer'),
        loadNearbyStars(base + 'data/nearby-stars.json', fetchJson),
        loadFigureDepths(base + 'data/figure-depths.json', fetchJson).catch(() => null),
        loadStarNames(base + 'data/star-names.json', fetchJson).catch(() => null),
      ])
        .then(([{ createViewer }, stars, depths, names]) => {
          if (visit !== generation) return;
          const named = names ? namedStars(names, stars.stars.length) : [];
          viewer = createViewer(host, choose, stars, outside, named, depths);
          const current = store.get();
          viewer.render(current);
          if (
            landing &&
            (outside === 'Sky' || outside === 'Constellation') &&
            current.exo === state.exo &&
            !window.matchMedia('(prefers-reduced-motion: reduce)').matches
          )
            viewer.approach(landing.reveal, landing.track);
          else landing?.reveal();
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
