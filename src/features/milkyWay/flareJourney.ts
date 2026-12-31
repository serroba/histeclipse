import { MAGNETAR_START } from '../../state/slices/sheets';
import type { LayerFactory, LayerHost } from '../../globe/layerHost';
import { element } from '../../ui/dom';
import { createTransport } from '../../ui/transport';
import { animationLoop } from '../../util/animationLoop';
import type { FeatureCore } from '../feature';
import { earthPanel, flareSources } from './flareEarth';
import { flareCamera, type FlareLens } from './flareGalaxy';
import { flareScene } from './flareScene';
import { DIRECT, ECHO, flareMoment, MOON, type FlareMoment } from './flareTime';
import './flareJourney.css';

function button(text: string, act: () => void) {
  const node = element('button', { type: 'button' }, text);
  node.onclick = act;
  return node;
}

const STAGES = [
  ['Star', MAGNETAR_START],
  ['Galaxy', 0],
  ['Atmosphere', DIRECT],
  ['Moon', MOON],
  ['Echo', ECHO],
] as const;

const sliderOptions = {
  min: String(MAGNETAR_START),
  max: String(ECHO),
  step: '1',
  'aria-label': 'Follow the wavefront',
};

function layout(
  context: FeatureCore,
  seek: (tick: number) => void,
  toggle: (playing: boolean) => void,
) {
  const scene = flareScene(context.base);
  const earth = earthPanel(context);
  const sources = flareSources();
  const transport = createTransport(
    { play: { className: 'flare-play' }, over: true, slider: sliderOptions },
    { onPlay: toggle, onSlide: seek },
  );
  const previous = button('‹', () => {
    seek(moment.previous);
  });
  previous.setAttribute('aria-label', 'Previous stop');
  const next = button('›', () => {
    seek(moment.next);
  });
  next.setAttribute('aria-label', 'Next stop');
  const jumps = STAGES.map(([name, tick]) =>
    button(name, () => {
      seek(tick);
    }),
  );
  const evidence = button('Sources', () => {
    toggle(false);
    sources.showModal();
  });
  const exit = () => {
    context.change((state) => ({ ...state, flare: null }));
  };
  const journey = element(
    'section',
    { class: 'flare-journey', hidden: '', 'aria-label': 'The magnetar flare' },
    element(
      'header',
      {},
      button('← Milky Way', exit),
      element('h2', {}, 'The magnetar flare'),
      evidence,
    ),
    element('div', { class: 'flare-body' }, scene.figure, earth.panel),
    element('div', { class: 'flare-controls' }, transport.play, previous, transport.slider, next),
    element('div', { class: 'flare-jumps' }, ...jumps),
  );
  document.body.append(journey, sources);
  transport.join(journey);
  let moment = flareMoment(0);
  return {
    journey,
    frame: scene.frame,
    exit,
    sources,
    transport,
    release: scene.release,
    draw(m: FlareMoment, playing: boolean) {
      moment = m;
      scene.show(m);
      earth.show(m);
      previous.disabled = m.tick === MAGNETAR_START;
      next.disabled = m.tick === ECHO;
      transport.render(playing, m.tick);
      transport.slider.value = String(m.tick);
      transport.slider.setAttribute(
        'aria-valuetext',
        m.when + ', ' + m.readout + ', ' + m.stop.title,
      );
      if (!playing) transport.play.setAttribute('aria-label', m.tick === ECHO ? 'Replay' : 'Play');
      const active = STAGES.findLastIndex(
        ([, tick]) => tick <= (m.local ? Math.max(DIRECT, m.tick) : m.tick),
      );
      jumps.forEach((jump, i) => {
        jump.setAttribute('aria-pressed', String(i === active));
      });
    },
  };
}

/** Give the journey the existing Galaxy canvas. Its labels and camera are
 * restored together, including the Stars drawer and the reader's focus. */
function frameJourney(host: LayerHost, lens: FlareLens, view: ReturnType<typeof layout>) {
  let previous: Element | null = null;
  function fit() {
    const rect = view.frame.getBoundingClientRect();
    if (!rect.width || !host.container.clientWidth) return;
    lens.camera = flareCamera(rect, host.container.getBoundingClientRect());
    host.requestRender();
  }
  const resize = new ResizeObserver(fit);
  function escape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || view.sources.open) return;
    event.stopImmediatePropagation();
    event.preventDefault();
    view.exit();
  }
  return {
    enter() {
      previous = document.activeElement;
      view.journey.hidden = false;
      document.body.classList.add('following-flare');
      document.addEventListener('keydown', escape, true);
      resize.observe(view.frame);
      view.journey.addEventListener('scroll', fit);
      window.addEventListener('resize', fit);
      fit();
    },
    leave() {
      resize.disconnect();
      view.journey.removeEventListener('scroll', fit);
      window.removeEventListener('resize', fit);
      document.removeEventListener('keydown', escape, true);
      lens.camera = null;
      document.body.classList.remove('following-flare');
      view.journey.hidden = true;
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    },
  };
}

/** Animate locally. Save progress roughly once per second and exactly on pause or seek,
 * without rerunning the whole viewer for every frame of the wave. */
function player(context: FeatureCore, host: LayerHost, lens: FlareLens) {
  let position = 0;
  let saved = 0;
  const view = layout(context, seek, toggle);
  const loop = animationLoop((dt) => {
    position = Math.min(ECHO, position + Math.min(dt, 0.25) * 20);
    draw(position < ECHO);
  }, 1 / 30);
  function draw(playing: boolean) {
    const tick = Math.round(position);
    if (!playing) loop.stop();
    view.draw(flareMoment(tick), playing);
    if (tick !== saved && (!playing || tick - saved >= 20)) {
      saved = tick;
      context.change((state) => ({ ...state, flare: tick }));
    }
  }
  function seek(tick: number) {
    position = tick;
    draw(false);
  }
  function toggle(playing: boolean) {
    if (playing) {
      if (position >= ECHO) seek(MAGNETAR_START);
      loop.start();
    }
    draw(playing);
  }
  const visibility = () => {
    if (document.hidden) toggle(false);
  };
  const display = frameJourney(host, lens, view);
  function close() {
    if (view.journey.hidden === true) return;
    loop.stop();
    document.removeEventListener('visibilitychange', visibility);
    view.sources.close();
    display.leave();
    view.release();
  }
  return {
    show(tick: number) {
      if (view.journey.hidden === true) {
        display.enter();
        view.transport.play.focus({ preventScroll: true });
        document.addEventListener('visibilitychange', visibility);
      } else if (tick === saved) return;
      saved = tick;
      seek(tick);
    },
    close,
    dispose() {
      close();
      view.sources.remove();
      view.journey.remove();
    },
  };
}

export function flareJourney(
  context: FeatureCore,
  lens: FlareLens = { camera: null },
): LayerFactory<number | null> {
  return (host) => {
    let journey: ReturnType<typeof player> | undefined;
    return {
      update(tick) {
        if (tick === null) journey?.close();
        else (journey ??= player(context, host, lens)).show(tick);
      },
      dispose() {
        journey?.dispose();
      },
    };
  };
}
