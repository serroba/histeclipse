/**
 * The universe's clock among the galaxies (#1950). The default Play opens the journey.
 * Map scrubbing and the observation mode retain their logarithmic axis from last scattering
 * to the present. Both views share the address's ageGyr and epoch.
 */

import { journey } from './journey';
import type { FrameUniverse } from './journeyCamera';
import { END } from './journeyTime';
import { EARLY_STAGES, MODELLED_NOTE, earlyStage } from '../../deepTime/beforeLight';
import {
  COSMIC_END,
  COSMIC_START,
  COSMIC_MARKS,
  cosmicAgeAt,
  cosmicAgeParam,
  cosmicFraction,
  closerWords,
  cmbNote,
  cosmicCloser,
  cosmicMarkAt,
  formatCosmicAge,
  formedNote,
  observedNote,
} from '../../deepTime/cosmicTime';
import type { Store } from '../../state/store';
import type { ViewState } from '../../state/viewState';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { createTransport } from '../../ui/transport';
import { animationLoop } from '../../util/animationLoop';

/** Seconds to play from the oldest light to today. */
const PLAY_SECONDS = 40;
/** The slider's steps from the oldest light to today. */
const STEPS = 1000;

export interface CosmicClock {
  readonly root: HTMLElement;
  /** Show the age `state` is at. */
  render(state: ViewState): void;
  /** Stop playing. */
  stop(): void;
}

/** The age `state` is at, Gyr: today unless the address says otherwise. */
export function ageOf(state: ViewState): number {
  return state.ageGyr ?? COSMIC_END;
}

/** Keep `ageGyr` as the address does: absent today. Moving the clock leaves any stage before
 * the oldest light (#1954). */
function setAge(store: Pick<Store<ViewState>, 'get' | 'set'>, ageGyr: number): void {
  const next = ageGyr >= COSMIC_END ? null : cosmicAgeParam(ageGyr);
  const state = store.get();
  if (state.ageGyr !== next || state.epoch !== null)
    store.set({ ...state, ageGyr: next, epoch: null });
}

/** The clock's Play button and slider, which runs along the axis in steps. */
const TRANSPORT = {
  play: { className: 'step cosmic-play', words: { play: 'Play the universe', pause: 'Pause' } },
  slider: {
    class: 'cosmic-slider',
    'aria-label': 'Age of the universe',
    min: '0',
    max: String(STEPS),
    step: '1',
  },
};

/**
 * What the sphere of the oldest light is at an age (#1951), and how much closer the view has
 * come; each line redrawn only when its words change.
 */
function lightNote() {
  const sphere = element('p', { class: 'cosmic-light' });
  const zoom = element('p', { class: 'cosmic-closer' });
  let said = '';
  let zoomed: string | null = '';
  return {
    root: [sphere, zoom] as const,
    show(ageGyr: number) {
      const words = cmbNote(ageGyr);
      if (words !== said) {
        said = words;
        sphere.replaceChildren(...citedText(words));
      }
      const closer = closerWords(cosmicCloser(ageGyr));
      if (closer !== zoomed) {
        zoomed = closer;
        zoom.textContent = closer ?? '';
        zoom.hidden = closer === null;
      }
    },
  };
}

/**
 * Fold the notes to keep the map and zoom rail in view (#1049). On a phone, upright or on its
 * side, the ways into the story wait behind it too (#2336).
 */
function foldButton() {
  const button = element('button', { type: 'button', class: 'cosmic-fold' });
  const phone = window.matchMedia('(max-width: 600px), (max-height: 500px)');
  function set(open: boolean): void {
    button.closest<HTMLElement>('.cosmic-bar')?.setAttribute('data-fold', open ? 'open' : 'folded');
    button.setAttribute('aria-expanded', String(open));
    button.replaceChildren(
      ...(open
        ? ['Less']
        : ['Moments', element('span', { class: 'cosmic-fold-rest' }, ' & sources')]),
    );
    button.setAttribute('aria-label', open ? 'Hide moments and sources' : 'Moments and sources');
  }
  button.addEventListener('click', () => {
    set(button.getAttribute('aria-expanded') !== 'true');
  });
  queueMicrotask(() => {
    set(false);
  });
  return {
    button,
    /** Into the story from a phone's moments: they fold, so coming back out finds the map. */
    away() {
      if (button.getAttribute('aria-expanded') !== 'true' || !phone.matches) return;
      set(false);
      // What was pressed is out of sight now: the story gives the focus back to this.
      button.focus();
    },
  };
}

/**
 * “What we observe” (#1953): today's galaxies lit only as their light leaves them, the past
 * light cone, in place of drawing them as they formed. Kept in the address as `galaxies`.
 */
function observedToggle(store: Pick<Store<ViewState>, 'get' | 'set'>) {
  const button = element('button', { type: 'button', class: 'cosmic-observed' }, 'What we observe');
  const note = element('p', { class: 'cosmic-observed-note' });
  let said = '';
  button.addEventListener('click', () => {
    const state = store.get();
    store.set({ ...state, galaxies: state.galaxies === 'observed' ? 'formed' : 'observed' });
  });
  return {
    button,
    note,
    show(state: ViewState, ageGyr: number) {
      const on = state.galaxies === 'observed';
      button.setAttribute('aria-pressed', String(on));
      // As formed, while today's galaxies come in, what they are not (#1986).
      const words = on ? observedNote(ageGyr) : (formedNote(ageGyr) ?? '');
      note.hidden = words === '';
      if (words !== said) {
        said = words;
        note.textContent = words;
      }
    },
  };
}

/**
 * Before the oldest light (#1954): the stages no light reaches us from, each modelled, with its
 * temperature and sources. Picking one holds the clock at the oldest light and fills the view
 * with that stage's glow; picking it again, or moving the clock, leaves it.
 */
function beforeLight(store: Pick<Store<ViewState>, 'get' | 'set'>, stop: () => void) {
  const about = element('p', { class: 'cosmic-stage-about' });
  const stages = element(
    'div',
    { class: 'cosmic-stages', role: 'group', 'aria-label': 'Stages before the oldest light' },
    ...EARLY_STAGES.map((stage) => {
      const button = element(
        'button',
        { type: 'button', 'data-stage': stage.id, 'aria-pressed': 'false' },
        stage.label,
      );
      button.addEventListener('click', () => {
        stop();
        const state = store.get();
        const epoch = state.epoch === stage.id ? null : stage.id;
        store.set({ ...state, epoch, ageGyr: cosmicAgeParam(COSMIC_START) });
      });
      return button;
    }),
  );
  const root = element(
    'details',
    { class: 'cosmic-before' },
    element('summary', {}, 'Before the oldest light'),
    element('p', { class: 'cosmic-modelled' }, ...citedText(MODELLED_NOTE)),
    stages,
    about,
  );
  let shown: string | null | undefined;
  return {
    root,
    show(state: ViewState) {
      if (state.epoch === shown) return;
      shown = state.epoch;
      const stage = state.epoch === null ? undefined : earlyStage(state.epoch);
      if (stage) root.open = true;
      about.hidden = stage === undefined;
      about.replaceChildren(...(stage ? citedText(stage.about) : []));
      for (const button of stages.querySelectorAll<HTMLElement>('[data-stage]'))
        button.setAttribute('aria-pressed', String(button.dataset['stage'] === state.epoch));
    },
  };
}

/** The age in words, or the stage before the oldest light being shown (#1954). */
export function clockWords(state: ViewState): string {
  const stage = state.epoch === null ? undefined : earlyStage(state.epoch);
  return stage ? stage.when : formatCosmicAge(ageOf(state));
}

/** A button for each mark, which goes to its age. */
function markButtons(go: (ageGyr: number) => void): HTMLElement {
  return element(
    'div',
    { class: 'cosmic-marks', role: 'group', 'aria-label': 'Moments in the universe’s story' },
    ...COSMIC_MARKS.map((mark) => {
      const button = element('button', { type: 'button', 'data-mark': mark.id }, mark.label);
      button.addEventListener('click', () => {
        go(mark.ageGyr);
      });
      return button;
    }),
  );
}

function mapClock(
  store: Pick<Store<ViewState>, 'get' | 'set'>,
  render: (state: ViewState) => void,
) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Where the playhead is along the axis, finer than the address keeps the age.
  let head = cosmicFraction(ageOf(store.get()));
  let playing = false;
  const loop = animationLoop((seconds) => {
    head = Math.min(1, head + seconds / PLAY_SECONDS);
    setAge(store, cosmicAgeAt(head));
    if (head >= 1) stop();
  }, 0.04);
  function stop(): void {
    if (!playing) return;
    playing = false;
    loop.stop();
    render(store.get());
  }
  function play(): void {
    head = cosmicFraction(ageOf(store.get()));
    if (motion.matches) {
      // No motion: each press goes to the next mark.
      const current = cosmicMarkAt(ageOf(store.get()));
      const next = COSMIC_MARKS[COSMIC_MARKS.indexOf(current) + 1];
      setAge(store, (next ?? COSMIC_MARKS[0])?.ageGyr ?? COSMIC_END);
      return;
    }
    if (head >= 1) head = 0;
    playing = true;
    setAge(store, cosmicAgeAt(head));
    loop.start();
  }
  function slide(value: number) {
    stop();
    head = value / STEPS;
    setAge(store, cosmicAgeAt(head));
  }
  function show(age: number, transport: ReturnType<typeof createTransport>) {
    if (!playing) head = cosmicFraction(age);
    transport.render(playing, Math.round(head * STEPS));
  }
  return { play, stop, slide, show };
}

function controlRail(transport: ReturnType<typeof createTransport>, fold: HTMLElement) {
  return element('div', { class: 'cosmic-rail' }, transport.play, transport.slider, fold);
}

/** Going into the story by one of `actions` stops the clock, and folds a phone's moments. */
function onEnter(actions: HTMLElement, stop: () => void, fold: { away(): void }): void {
  const enter = (): void => {
    stop();
    fold.away();
  };
  actions.addEventListener('click', enter, true);
}

export function mountCosmicClock(
  store: Pick<Store<ViewState>, 'get' | 'set'>,
  frame: FrameUniverse = () => undefined,
): CosmicClock {
  const map = mapClock(store, render);
  const { stop } = map;
  const transport = createTransport(TRANSPORT, {
    onPlay: (next) => {
      if (tour.open()) {
        if (next) tour.play();
        else tour.pause();
      } else if (next && store.get().galaxies !== 'observed') tour.begin();
      else if (next) map.play();
      else stop();
    },
    onSlide: (value) => {
      if (tour.open()) {
        tour.seek((END * value) / STEPS);
        return;
      }
      map.slide(value);
    },
  });
  const about = element('p', { class: 'cosmic-about' });
  const light = lightNote();
  const observed = observedToggle(store);
  const before = beforeLight(store, stop);
  const marks = markButtons((ageGyr) => {
    stop();
    setAge(store, ageGyr);
  });
  const fold = foldButton();
  const rail = controlRail(transport, fold.button);
  const tour = journey(store, frame, transport, rail, () => {
    render(store.get());
  });
  onEnter(tour.actions, stop, fold);
  const root = element(
    'div',
    { class: 'cosmic-bar', role: 'group', 'aria-label': 'The universe’s clock' },
    rail,
    tour.actions,
    marks,
    about,
    ...light.root,
    observed.button,
    observed.note,
    before.root,
    tour.dialog,
  );
  transport.join(root);
  let shownMark: string | null = null;
  function render(state: ViewState): void {
    if (tour.open()) return;
    if (state.flare !== null) stop();
    tour.update(state);
    const age = ageOf(state);
    map.show(age, transport);
    const mark = cosmicMarkAt(age);
    const words = formatCosmicAge(age);
    transport.slider.setAttribute('aria-valuetext', `${words}: ${mark.label}`);
    light.show(age);
    observed.show(state, age);
    before.show(state);
    if (mark.id !== shownMark) {
      shownMark = mark.id;
      about.replaceChildren(...citedText(mark.about));
      for (const button of marks.querySelectorAll<HTMLElement>('[data-mark]'))
        button.toggleAttribute('data-current', button.dataset['mark'] === mark.id);
    }
  }
  return {
    root,
    render,
    stop() {
      stop();
      tour.stop();
    },
  };
}
