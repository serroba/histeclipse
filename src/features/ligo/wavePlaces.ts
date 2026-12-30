import type { Globe } from '../../globe/globe';
import type { WaveView } from './waveView';
import type { WaveStage } from './waveStage';
import { GALAXY_VIEW, type Wave } from '../../state/slices/display';
import { momentFromDate, type ViewState } from '../../state/viewState';
import { element } from '../../ui/dom';
import type { WaveContext } from './body';

/** Keep the viewpoint we came from, including a galaxy close-up, separate
 * from the event's Earth and from visits along the deep-time axis. */
export function wavePlaces({ store, globe, stop, sync }: WaveContext): {
  back: HTMLButtonElement;
  start(wave: Wave): void;
  visit(ma: number): void;
  close: () => void;
} {
  let before: ViewState;
  let home: ViewState;
  const back = element('button', { type: 'button', class: 'wave-return', hidden: '' });
  back.onclick = () => {
    stop();
    store.set(() => home);
    globe.setCamera(home.camera, 'instant');
  };
  return {
    back,
    start(wave: Wave) {
      stop();
      before = store.get();
      const date = wave === 'gw170817' ? '2017-08-17T12:41Z' : '2015-09-14T09:50Z';
      home = {
        ...before,
        ...GALAXY_VIEW,
        cosmos: null,
        close: null,
        ageGyr: null,
        epoch: null,
        layers: new Set(),
        time: momentFromDate(new Date(date)),
        waveChapter: 'journey',
      };
      back.textContent = 'Resume ' + wave.toUpperCase();
      queueMicrotask(() => {
        if (store.get().wave !== wave || store.get().ma !== null) return;
        // Clearing the card completes the step that opened this lazy part.
        if (before.cosmos !== null) sync.step(true);
        store.set((state) => ({ ...home, waveChapter: state.waveChapter }));
      });
    },
    visit(ma: number) {
      home = store.get();
      const human = ma === 0.315;
      const target = human ? { latitude: 22, longitude: 26 } : { latitude: 21, longitude: -89 };
      const camera = { target, distance: 4.5 };
      store.set((state) => ({
        ...state,
        ma,
        deepScale: human ? 'ice' : ma > 540 ? 'eons' : 'all',
        deepWindow: null,
        humanSpecies: human ? 'sapiens' : state.humanSpecies,
        layers: new Set(human ? ['humans'] : ma === 66 ? ['impacts'] : []),
        camera,
      }));
      globe.setCamera(camera, 'instant');
    },
    close() {
      stop();
      store.set(() => ({ ...before, wave: null, waveChapter: 'source' }));
      globe.setCamera(before.camera, 'instant');
    },
  };
}

/** The wave over the globe, or gone: the globe draws nothing under it meanwhile. */
function cover(
  on: boolean,
  shown: readonly HTMLElement[],
  globe: Pick<Globe, 'controlShower'>,
  journey = false,
): void {
  for (const element of shown) element.hidden = !on;
  document.documentElement.classList.toggle('is-explaining', on);
  document.documentElement.classList.toggle('is-wave-journey', on && journey);
  globe.controlShower(on && !journey ? 'cover' : 'uncover');
  shown[0]?.dispatchEvent(new Event('science-resize', { bubbles: true }));
}

export function waveScreen(
  { globe }: WaveContext,
  container: HTMLElement,
  stage: WaveStage,
  back: HTMLElement,
  view: () => WaveView | null,
): {
  readonly visiting: boolean;
  display(away: boolean): void;
  hide(): void;
} {
  function hold(): void {
    stage.play.set(false);
    stage.flight.render(false);
    view()?.setPlaying(false);
  }
  function explore(e: Event): void {
    if (
      stage.root.hidden === false &&
      stage.root.dataset['chapter'] === 'journey' &&
      e.target instanceof Element &&
      e.target.closest('.zoom-rail, [data-testid="globe"], .wave-3d.at-origin canvas')
    )
      hold();
  }
  document.addEventListener('pointerdown', explore, true);
  document.addEventListener('wheel', explore, { capture: true, passive: true });
  const resized = () => stage.root.dispatchEvent(new Event('science-resize', { bubbles: true }));
  new ResizeObserver(resized).observe(stage.root);
  let visiting = false;
  function display(away: boolean) {
    visiting = away;
    back.hidden = !away;
    if (away) {
      hold();
      stage.collapse();
    }
    view()?.visit(away);
    cover(!away, [container, stage.root], globe, stage.root.dataset['chapter'] === 'journey');
  }

  return {
    get visiting() {
      return visiting;
    },
    display,
    hide() {
      back.hidden = true;
      cover(false, [container, stage.root], globe);
    },
  };
}
