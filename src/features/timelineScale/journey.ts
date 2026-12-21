import { WEBB_GALAXIES, webbTarget, type WebbGalaxy } from '../../data/webbGalaxies';
import { COSMIC_END } from '../../deepTime/cosmicTime';
import { GALAXY_VIEW } from '../../state/slices/display';
import type { Store } from '../../state/store';
import type { ViewState } from '../../state/viewState';
import { element } from '../../ui/dom';
import type { Transport } from '../../ui/transport';
import { animationLoop } from '../../util/animationLoop';
import type { scene } from './cosmicScene';
import type { Explorer } from './webExplorer';
import { action, evidence, type Visit } from './journeyEvidence';
import {
  END,
  GALAXIES,
  REVEAL,
  STOPS,
  momentAt,
  secondsAt,
  type JourneyMoment,
} from './journeyTime';
import './journey.css';
import { expansionGuide } from './expansionGuide';
import { showSlice } from './pullbackGuide';
import { TRAVEL } from './pullback';
import { updateClock, type FrameUniverse } from './journeyCamera';

type ClockStore = Pick<Store<ViewState>, 'get' | 'set'>;
type Paint = ReturnType<typeof scene>;

function caption(m: JourneyMoment, layer: ReturnType<Paint> | undefined) {
  if (m.pullback && m.boxWidth <= 0.22) return 'Galaxy surveys · Present distances';
  if (layer === 'unavailable') return 'Simulation unavailable · Reopen to retry';
  if (!layer || layer === 'loading') return 'Loading the scene…';
  if (layer === 'planck') return 'ESA/Planck and the Planck Collaboration · Enhanced contrast';
  if (layer === 'plasma') return 'Illustration · Hot plasma';
  if (m.pullback && m.boxWidth < 1.6) return 'Simulation and survey · Scale comparison';
  if (m.t < 11.55) return 'Simulated matter density · False colour';
  return 'Simulated matter · Illustrative starlight';
}

function visuals(pause: () => void) {
  const canvas = element('canvas', { 'aria-hidden': 'true' });
  const title = element('h2', { 'aria-live': 'polite' });
  const age = element('p');
  const credit = element('span', { class: 'cosmic-credit' });
  const guide = expansionGuide();
  const field = element('div', { class: 'cosmic-field' }, canvas);
  const heading = element('div', { class: 'cosmic-heading' }, credit, title, age);
  let paint: Paint | undefined;
  let explorer: Explorer | undefined;
  let previous = '';
  function show(m: JourneyMoment) {
    const visible = showSlice(field, m);
    const view = explorer?.paint(m, visible);
    const inVolume = view?.alpha === 1;
    const layer = visible ? (inVolume ? 'web' : paint?.(m)) : undefined;
    guide.show(m, view?.width);
    if (previous !== m.name) {
      title.textContent = m.name;
      previous = m.name;
    }
    age.textContent = m.when + ' since the Big Bang';
    credit.textContent =
      inVolume && !m.pullback
        ? 'Simulated matter in 3D · Illustrative starlight'
        : caption(m, layer);
  }
  return {
    heading,
    field,
    guide,
    show,
    moment: (t: number) => momentAt(t, explorer?.presentWidth),
    async load(refresh: () => void, active: () => boolean) {
      if (typeof WebGL2RenderingContext !== 'undefined') {
        void import('./webExplorer').then(
          (module) => {
            if (active()) {
              explorer = module.webExplorer(field, heading, refresh, pause);
              refresh();
            }
          },
          () => {
            /* The projected slice remains available. */
          },
        );
      }
      const module = await import('./cosmicScene');
      if (active()) paint = module.scene(canvas, refresh);
    },
    release() {
      explorer?.dispose();
      explorer = undefined;
      paint = undefined;
      canvas.width = canvas.height = 1;
    },
    fail() {
      credit.textContent = 'Scene unavailable · Reopen to retry';
    },
  };
}

interface Controls {
  resize: () => void;
  pause: () => void;
  seek(seconds: number): void;
  leave: () => void;
  visit: Visit;
}

function layout(controls: Controls) {
  const sky = visuals(controls.pause);
  const details = evidence(controls.visit);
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
          details.sources(momentAt(time));
        }),
        close,
      ),
    ),
    deck,
    details.dialog,
  );
  let time = 0;
  const webb = action('Webb galaxies', () => {
    controls.pause();
    details.webb();
  });
  function draw(m: JourneyMoment) {
    time = m.t;
    sky.show(m);
    dialog.toggleAttribute('data-arrived', m.t >= REVEAL + TRAVEL);
    if (dialog.hasAttribute('data-pullback') !== !!m.pullback) {
      dialog.toggleAttribute('data-pullback', !!m.pullback);
      if (m.pullback) sky.heading.append(sky.guide.ruler);
      else deck.prepend(sky.guide.ruler);
      strip.scrollLeft = m.pullback ? strip.scrollWidth : 0;
    }
    const index = STOPS.findLastIndex(([, at]) => m.t >= at);
    stops.forEach((button, i) => button.toggleAttribute('data-current', i === index));
    webb.toggleAttribute('data-highlight', m.t >= GALAXIES);
  }
  return {
    dialog,
    sky,
    details,
    slots,
    webb,
    draw,
    refresh: () => {
      if (dialog.open) draw(sky.moment(time));
    },
  };
}
function stage(controls: Controls) {
  const { dialog, sky, details, slots, webb, draw, refresh } = layout(controls);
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
    slots.replaceChildren(transport.play, transport.slider, webb);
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
  return { dialog, details, open, close: closeStage, draw, moment: sky.moment };
}

function navigate(store: ClockStore, item: WebbGalaxy, kind: 'sky' | 'light') {
  const sky = kind === 'sky';
  store.set({
    ...store.get(),
    ...GALAXY_VIEW,
    cosmos: sky ? 'webb-' + item.id : item.id,
    ageGyr: sky ? null : item.ageGyr,
    epoch: null,
    cosmicScale: 'physical',
    galaxies: 'formed',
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

function player(
  store: ClockStore,
  frame: FrameUniverse,
  transport: Transport,
  rail: HTMLElement,
  render: () => void,
) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let t = 0,
    playing = false;
  const sync = updateClock(store, frame);
  let back: number | undefined;
  const screen = stage({
    pause,
    seek,
    leave,
    resize: () => {
      draw(true);
    },
    visit(item, kind) {
      back = t;
      leave();
      navigate(store, item, kind);
    },
  });
  const loop = animationLoop((seconds) => {
    t = Math.min(END, t + seconds);
    draw(false);
  }, 1 / 30);
  function draw(commit: boolean) {
    const m = screen.moment(t);
    sync(m, commit);
    if (t >= END) {
      leave();
      return;
    }
    screen.draw(m);
    showTime(transport, m, playing, motion.matches);
  }
  function pause() {
    playing = false;
    loop.stop();
    if (screen.dialog.open) draw(true);
  }
  function leave() {
    if (!screen.dialog.open) return;
    playing = false;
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
    playing = true;
    draw(true);
    if (screen.dialog.open) loop.start();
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
  const back = action('Back to timeline', () => {
    const time = story.returnTime() ?? GALAXIES;
    store.set({ ...store.get(), cosmos: null });
    story.start(time, false);
  });
  back.className = 'cosmic-return';
  const actions = element('div', { class: 'cosmic-shortcuts' }, start, galaxies, back);
  function update(state: ViewState) {
    back.hidden = story.returnTime() === undefined && !webbTarget(state.cosmos);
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
