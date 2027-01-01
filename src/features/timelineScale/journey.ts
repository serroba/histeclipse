import { WEBB_GALAXIES, webbTarget } from '../../data/webbGalaxies';
import { COSMIC_END } from '../../deepTime/cosmicTime';
import { followsLight, GALAXY_VIEW } from '../../state/slices/display';
import type { Store } from '../../state/store';
import type { ViewState } from '../../state/viewState';
import { element } from '../../ui/dom';
import type { Transport } from '../../ui/transport';
import { animationLoop } from '../../util/animationLoop';
import { action, evidence } from './journeyEvidence';
import type { Destinations } from './chapterObservations';
import { surveyVisit } from '../../data/observedFields';
import {
  END,
  GALAXIES,
  LIGHT,
  REVEAL,
  STOPS,
  momentAt,
  secondsAt,
  type JourneyMoment,
} from './journeyTime';
import { visuals } from './journeyVisuals';
import './journey.css';
import { TRAVEL } from './pullback';
import { pullbackControls } from './pullbackControls';
import { updateClock, type FrameUniverse } from './journeyCamera';

type ClockStore = Pick<Store<ViewState>, 'get' | 'set'>;

interface Controls {
  resize: () => void;
  pause: () => void;
  hold: (active: boolean) => void;
  travel(seconds: number): void;
  seek(seconds: number): void;
  leave: () => void;
  navigate: (cosmos: string, ageGyr: number | null) => void;
}

function observationDialog(controls: Controls, sky: ReturnType<typeof visuals>) {
  const routes: Destinations = {
    visit(item, kind) {
      if (kind === 'sky') controls.navigate('webb-' + item.id, null);
      else controls.navigate(item.id, item.ageGyr);
    },
    survey(field) {
      controls.navigate('visit-' + field, null);
    },
    canLook: sky.canLook,
    look(point) {
      details.dialog.close();
      sky.look(point);
      controls.seek(LIGHT);
    },
  };
  const details = evidence(routes);
  return details;
}

function layout(controls: Controls) {
  const sky = visuals(controls.hold);
  const details = observationDialog(controls, sky);
  const slots = element('div', { class: 'cosmic-rail' });
  const stops = STOPS.map(([label, seconds]) =>
    action(label, () => {
      controls.seek(seconds);
    }),
  );
  const strip = element('div', { class: 'cosmic-stops' }, ...stops);
  const consoleBar = element('div', { class: 'cosmic-console' }, slots, strip);
  const deck = element('div', { class: 'cosmic-deck' }, sky.guide.ruler, consoleBar);
  const close = action('Exit', controls.leave);
  const dialog = element(
    'dialog',
    { class: 'cosmic-story', 'aria-label': 'From the Big Bang to today' },
    sky.field,
    sky.guide.pair,
    sky.guide.rings,
    element(
      'div',
      { class: 'cosmic-top' },
      sky.heading,
      element(
        'div',
        { class: 'cosmic-actions' },
        sky.guide.toggle,
        action('Sources', () => {
          controls.pause();
          details.sources(current);
        }),
        close,
      ),
    ),
    deck,
    details.dialog,
  );
  let current = momentAt(0);
  const observe = action('Observations', () => {
    controls.pause();
    const { chapter } = current;
    if (chapter === 'Early galaxies') details.webb();
    else details.observe(chapter);
  });
  observe.setAttribute('data-highlight', '');
  observe.setAttribute('aria-haspopup', 'dialog');
  function draw(m: JourneyMoment) {
    current = m;
    sky.show(m);
    dialog.toggleAttribute('data-arrived', m.t >= REVEAL + TRAVEL);
    if (dialog.hasAttribute('data-pullback') !== !!m.pullback) {
      dialog.toggleAttribute('data-pullback', !!m.pullback);
      if (m.pullback) sky.heading.append(sky.guide.ruler);
      else deck.prepend(sky.guide.ruler);
      strip.scrollLeft = m.pullback ? strip.scrollWidth : 0;
    }
    const { chapter } = m;
    stops.forEach((button) =>
      button.toggleAttribute('data-current', button.textContent === chapter),
    );
    const label = chapter === 'Early galaxies' ? 'Webb galaxies' : 'Observations';
    if (observe.textContent !== label) observe.textContent = label;
  }
  return {
    dialog,
    sky,
    details,
    slots,
    observe,
    draw,
    refresh: () => {
      if (dialog.open) draw(sky.moment(current.t));
    },
  };
}
function stage(store: ClockStore, controls: Controls) {
  const { dialog, sky, details, slots, observe, draw, refresh } = layout(controls);
  const route = pullbackControls(store, sky, controls);
  sky.guide.rings.after(route.surface);
  const keys = () => {
    if (document.hidden) controls.pause();
  };
  let generation = 0;
  dialog.oncancel = (event) => {
    event.preventDefault();
    controls.leave();
  };
  function open(transport: Transport) {
    const visit = ++generation;
    slots.replaceChildren(transport.play, transport.slider, observe);
    dialog.showModal();
    transport.play.focus({ preventScroll: true });
    document.addEventListener('visibilitychange', keys);
    window.addEventListener('resize', controls.resize);
    window.addEventListener('popstate', controls.leave);
    void sky
      .load(refresh, () => visit === generation)
      .then(
        () => {
          if (visit === generation) refresh();
        },
        () => {
          if (visit === generation) sky.fail();
        },
      );
  }
  function closeStage() {
    generation++;
    details.dialog.close();
    dialog.close();
    document.removeEventListener('visibilitychange', keys);
    window.removeEventListener('resize', controls.resize);
    window.removeEventListener('popstate', controls.leave);
    sky.release();
  }
  return {
    dialog,
    details,
    open,
    close: closeStage,
    draw(m: JourneyMoment) {
      route.show(m);
      draw(m);
    },
    moment: sky.moment,
  };
}

function navigate(store: ClockStore, cosmos: string, ageGyr: number | null) {
  store.set({
    ...store.get(),
    ...GALAXY_VIEW,
    cosmos,
    ageGyr,
    epoch: null,
    cosmicScale: 'physical',
    galaxies: followsLight(cosmos) ? 'observed' : 'formed',
  });
}

function resetSelection(store: ClockStore) {
  const state = store.get();
  if (state.cosmos !== null || state.galaxies === 'observed')
    store.set({ ...state, cosmos: null, galaxies: 'formed' });
}

function showTime(transport: Transport, m: JourneyMoment, playing: boolean, reduced: boolean) {
  transport.render(playing, Math.round((m.t * 1000) / END));
  if (reduced) transport.play.setAttribute('aria-label', 'Next chapter');
  else if (!playing) transport.play.setAttribute('aria-label', 'Play the universe');
  transport.slider.setAttribute('aria-valuetext', m.when + ': ' + m.name);
}

// Holding the scene suspends frames without changing the playback control.
// Explicit Pause, chapter changes and leaving the journey still take priority.
function playbackLoop(advance: (seconds: number) => void) {
  const loop = animationLoop(advance, 1 / 30);
  let playing = false;
  return {
    get playing() {
      return playing;
    },
    start() {
      playing = true;
      loop.start();
    },
    stop() {
      playing = false;
      loop.stop();
    },
    hold: (active: boolean) => {
      if (!playing) return;
      if (active) loop.stop();
      else loop.start();
    },
  };
}

function player(
  store: ClockStore,
  frame: FrameUniverse,
  transport: Transport,
  rail: HTMLElement,
  render: () => void,
) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let t = 0;
  const sync = updateClock(store, frame);
  let back: number | undefined;
  const loop = playbackLoop((seconds) => {
    t = Math.min(END, t + seconds);
    draw(false);
  });
  const screen = stage(store, {
    pause,
    hold: loop.hold,
    travel(seconds) {
      t = seconds;
      draw(true);
    },
    seek,
    leave,
    resize: () => {
      draw(true);
    },
    navigate(cosmos, ageGyr) {
      back = t;
      leave();
      navigate(store, cosmos, ageGyr);
    },
  });
  function draw(commit: boolean) {
    const m = screen.moment(t);
    sync(m, commit);
    if (t >= END) {
      leave();
      return;
    }
    screen.draw(m);
    showTime(transport, m, loop.playing, motion.matches);
  }
  function pause() {
    loop.stop();
    if (screen.dialog.open) draw(true);
  }
  function leave() {
    if (!screen.dialog.open) return;
    loop.stop();
    motion.removeEventListener('change', pause);
    screen.close();
    transport.play.setAttribute('aria-label', 'Play the universe');
    rail.prepend(transport.play, transport.slider);
    render();
    transport.play.focus({ preventScroll: true });
  }
  function seek(seconds: number) {
    t = seconds;
    pause();
  }
  function play() {
    if (motion.matches) {
      seek(STOPS.find(([, at]) => at > t)?.[1] ?? END);
      return;
    }
    loop.start();
    draw(true);
  }
  function start(seconds: number, run: boolean) {
    back = undefined;
    t = seconds;
    resetSelection(store);
    screen.open(transport);
    motion.addEventListener('change', pause);
    if (run && !motion.matches) play();
    else seek(t);
  }
  return { screen, start, play, pause, seek, leave, returnTime: () => back };
}

interface Journey {
  dialog: HTMLDialogElement;
  actions: HTMLElement;
  open(): boolean;
  update(state: ViewState): void;
  begin(): void;
  play(): void;
  pause(): void;
  seek(seconds: number): void;
  stop(): void;
}

export function journey(
  store: ClockStore,
  frame: FrameUniverse,
  transport: Transport,
  rail: HTMLElement,
  render: () => void,
): Journey {
  const story = player(store, frame, transport, rail, render);
  const { screen } = story;
  const open = () => screen.dialog.open;
  const start = action('Big Bang', () => {
    story.start(0, false);
  });
  const galaxies = action('Webb galaxies', () => {
    const first = webbTarget(store.get().cosmos) ?? WEBB_GALAXIES[0];
    story.start(GALAXIES, false);
    screen.details.webb(first);
  });
  const today = action('Observations', () => {
    story.start(REVEAL + TRAVEL, false);
    screen.details.observe('Today');
  });
  const back = action('Back to timeline', () => {
    const time =
      story.returnTime() ?? (surveyVisit(store.get().cosmos) ? REVEAL + TRAVEL : GALAXIES);
    store.set({ ...store.get(), cosmos: null });
    story.start(time, false);
  });
  back.className = 'cosmic-return';
  const actions = element('div', { class: 'cosmic-shortcuts' }, start, galaxies, today, back);
  function update(state: ViewState) {
    back.hidden =
      story.returnTime() === undefined && !webbTarget(state.cosmos) && !surveyVisit(state.cosmos);
    today.hidden = !back.hidden || state.ageGyr !== null;
  }
  function begin() {
    const state = store.get();
    const at =
      state.ageGyr === null || state.ageGyr >= COSMIC_END
        ? 0
        : secondsAt(state.ageGyr, state.epoch);
    story.start(at, true);
  }
  return {
    dialog: screen.dialog,
    actions,
    open,
    update,
    begin,
    play: story.play,
    pause: story.pause,
    seek: story.seek,
    stop() {
      story.leave();
    },
  };
}
