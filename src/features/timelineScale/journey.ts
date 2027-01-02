import { WEBB_GALAXIES, webbTarget } from '../../data/webbGalaxies';
import { COSMIC_END } from '../../deepTime/cosmicTime';
import { followsLight, GALAXY_VIEW } from '../../state/slices/display';
import type { Store } from '../../state/store';
import type { ViewState } from '../../state/viewState';
import { element } from '../../ui/dom';
import type { Transport } from '../../ui/transport';
import type { Destinations } from './chapterObservations';
import { journeyCorner, type Reading } from './journeyCorner';
import { storyPlaces } from './journeyPlace';
import { playbackLoop } from './journeyPlayback';
import { action } from './observationMedia';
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
  /** The reader opens something in the corner, or puts it away: the clock holds. */
  read: (what: Reading | null) => void;
  travel(seconds: number): void;
  seek(seconds: number): void;
  leave: () => void;
  navigate: (cosmos: string, ageGyr: number | null) => void;
}

function destinations(controls: Controls, sky: ReturnType<typeof visuals>): Destinations {
  return {
    visit(item, kind) {
      if (kind === 'sky') controls.navigate('webb-' + item.id, null);
      else controls.navigate(item.id, item.ageGyr);
    },
    survey(field) {
      controls.navigate('visit-' + field, null);
    },
    canLook: sky.canLook,
    look(point) {
      controls.read(null);
      sky.look(point);
      controls.seek(LIGHT);
    },
  };
}

function layout(controls: Controls) {
  const sky = visuals(controls.hold);
  const corner = journeyCorner(destinations(controls, sky), controls.read);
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
      element('div', { class: 'cosmic-actions' }, sky.guide.toggle, close),
    ),
    corner.root,
    deck,
  );
  let current = momentAt(0);
  function draw(m: JourneyMoment) {
    current = m;
    sky.show(m);
    corner.show(m);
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
  }
  return {
    dialog,
    sky,
    corner,
    slots,
    draw,
    refresh: () => {
      if (dialog.open) draw(sky.moment(current.t));
    },
  };
}
function stage(store: ClockStore, controls: Controls) {
  const { dialog, sky, corner, slots, draw, refresh } = layout(controls);
  const route = pullbackControls(store, sky, controls);
  sky.guide.rings.after(route.surface);
  const keys = () => {
    if (document.hidden) controls.pause();
  };
  let generation = 0;
  let showing = false;
  // Escape, or a phone's Back, puts away what is open before it leaves the story: what is open has
  // a step of its own (`closeStep.ts`) where the browser would not ask the dialog every time.
  dialog.oncancel = (event) => {
    event.preventDefault();
    if (event.cancelable && corner.reading() !== null) controls.read(null);
    else controls.leave();
  };
  dialog.onclose = () => {
    if (!dialog.open) controls.leave();
  };
  function open(transport: Transport) {
    const visit = ++generation;
    slots.replaceChildren(transport.play, transport.slider);
    showing = true;
    dialog.showModal();
    transport.play.focus({ preventScroll: true });
    document.addEventListener('visibilitychange', keys);
    window.addEventListener('resize', controls.resize);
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
    showing = false;
    corner.read(null);
    dialog.close();
    document.removeEventListener('visibilitychange', keys);
    window.removeEventListener('resize', controls.resize);
    sky.release();
  }
  return {
    dialog,
    corner,
    showing: () => showing,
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

type Stage = ReturnType<typeof stage>;

/** The story's time: what it shows of it, and what moves it. */
function timekeeper(
  sync: ReturnType<typeof updateClock>,
  transport: Transport,
  motion: MediaQueryList,
  screen: () => Stage,
  leave: () => void,
) {
  let t = 0;
  const loop = playbackLoop((seconds) => {
    t = Math.min(END, t + seconds);
    draw(false);
  });
  function draw(commit: boolean) {
    const m = screen().moment(t);
    sync(m, commit);
    if (t >= END) {
      leave();
      return;
    }
    screen().draw(m);
    showTime(transport, m, loop.playing, motion.matches);
  }
  function pause() {
    loop.stop();
    if (screen().showing()) draw(true);
  }
  function seek(seconds: number) {
    t = seconds;
    pause();
  }
  return {
    loop,
    draw,
    pause,
    seek,
    now: () => t,
    travel: (seconds: number) => {
      t = seconds;
      draw(true);
    },
    play() {
      if (motion.matches) {
        seek(STOPS.find(([, at]) => at > t)?.[1] ?? END);
        return;
      }
      loop.start();
      draw(true);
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
  const time = timekeeper(updateClock(store, frame), transport, motion, () => screen, leave);
  const { pause, seek, travel } = time;
  let back: number | undefined;
  const screen: Stage = stage(store, {
    pause,
    hold: time.loop.hold,
    travel,
    seek,
    read,
    leave,
    resize: () => {
      time.draw(true);
    },
    navigate(cosmos, ageGyr) {
      back = time.now();
      places.left({ t: back, reading: screen.corner.reading() });
      close();
      navigate(store, cosmos, ageGyr);
    },
  });
  const places = storyPlaces((place) => {
    if (!screen.showing()) open(place.t);
    screen.corner.read(place.reading);
    time.draw(true);
  }, leave);
  function read(what: Reading | null) {
    pause();
    screen.corner.read(what);
    if (what === null) places.put();
    else places.opened({ t: time.now(), reading: what });
  }
  function leave() {
    if (!screen.showing()) return;
    places.end();
    close();
  }
  function close() {
    time.loop.stop();
    motion.removeEventListener('change', pause);
    screen.close();
    transport.play.setAttribute('aria-label', 'Play the universe');
    rail.prepend(transport.play, transport.slider);
    render();
    transport.play.focus({ preventScroll: true });
  }
  function play() {
    // What is read would change under the reader.
    if (!motion.matches && screen.corner.reading() !== null) read(null);
    time.play();
  }
  function open(seconds: number) {
    back = undefined;
    resetSelection(store);
    screen.open(transport);
    motion.addEventListener('change', pause);
    seek(seconds);
  }
  function start(seconds: number, run: boolean) {
    places.begin();
    open(seconds);
    if (run && !motion.matches) play();
  }
  return { screen, start, play, pause, seek, read, leave, returnTime: () => back };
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
  const open = () => screen.showing();
  const start = action('Big Bang', () => {
    story.start(0, false);
  });
  // To the farthest, where it is in the sky: the view tells of it there, and lists the others.
  const galaxies = action('Webb galaxies', () => {
    navigate(store, 'webb-' + WEBB_GALAXIES[0].id, null);
  });
  const today = action('Observations', () => {
    story.start(REVEAL + TRAVEL, false);
    story.read('observed');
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
