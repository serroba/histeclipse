import type { ViewState } from '../../state/viewState';
import {
  MAGNETAR_START,
  FLARE_WIDE,
  FLARE_DISTANCE,
  FLARE_APPROACH,
  FLARE_BEARING,
} from '../../state/slices/sheets';
import { needing } from '../../globe/layerCapabilities';
import type { LayerFactory, LayerHost } from '../../globe/layerHost';
import { element } from '../../ui/dom';
import { createTransport } from '../../ui/transport';
import { animationLoop } from '../../util/animationLoop';
import type { FeatureContext } from '../feature';
import { earthPanel, flareSources } from './flareEarth';
import { stellarVantage } from './armView';
import { flareScene } from './flareScene';
import { arrivalDistance } from '../../state/flareClock';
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

type Context = FeatureContext<'overPage' | 'camera'>;

/** What the journey rests on, read in its panel in the place of the moment's story. */
function evidence(pause: () => void) {
  const sources = flareSources();
  const open = button('Sources', () => {
    const opening = sources.hidden !== false;
    if (opening) pause();
    read(opening);
  });
  open.setAttribute('aria-expanded', 'false');
  function read(reading: boolean): void {
    if (sources.hidden === !reading) return;
    sources.hidden = !reading;
    open.setAttribute('aria-expanded', String(reading));
    if (!reading) return;
    sources.scrollTop = 0;
    sources.focus({ preventScroll: true });
  }
  return { sources, open, read, reading: () => sources.hidden === false };
}

function layout(
  context: Context,
  host: LayerHost<'holdPoint'>,
  seek: (tick: number, recenter?: boolean) => void,
  toggle: (playing: boolean) => void,
) {
  const scene = flareScene(host);
  const earth = earthPanel(context);
  const { sources, open, read, reading } = evidence(() => {
    toggle(false);
  });
  const transport = createTransport(
    { play: { className: 'flare-play' }, over: true, slider: sliderOptions },
    { onPlay: toggle, onSlide: seek },
  );
  const previous = button('‹', () => {
    seek(moment.previous, moment.previous >= FLARE_APPROACH);
  });
  previous.setAttribute('aria-label', 'Previous stop');
  const next = button('›', () => {
    seek(moment.next, moment.next >= FLARE_APPROACH);
  });
  next.setAttribute('aria-label', 'Next stop');
  const jumps = STAGES.map(([name, tick]) =>
    button(name, () => {
      seek(tick, true);
    }),
  );
  const journey = element(
    'section',
    { class: 'flare-journey', hidden: '', 'aria-label': 'The magnetar flare' },
    sources,
    earth.panel,
    element(
      'div',
      { class: 'flare-controls' },
      transport.play,
      previous,
      transport.slider,
      next,
      open,
    ),
    element('div', { class: 'flare-jumps' }, ...jumps),
  );
  context.overPage.add(journey, 'timeline');
  transport.join(journey);
  let moment = flareMoment(0);
  return {
    journey,
    reading,
    read,
    transport,
    release: () => {
      scene.release();
    },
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

function follow(camera: Context['camera'], tick: number, previous: number, recenter: boolean) {
  const arriving = tick >= FLARE_APPROACH;
  const crossing = arriving !== previous >= FLARE_APPROACH;
  const wide = tick >= FLARE_WIDE;
  const distance = arriving
    ? arrivalDistance(tick)
    : wide
      ? FLARE_DISTANCE
      : stellarVantage().distance;
  const target = arriving ? FLARE_BEARING : stellarVantage().target;
  if (crossing) return { target, distance };
  // Begin a glide before moving the point so a jump from Earth to the Moon
  // starts at the reader's current eye. While playing, keep their bearing.
  if (arriving && recenter) camera.setCamera({ target, distance });
  else if (!arriving && (recenter || wide !== previous >= FLARE_WIDE)) camera.zoomTo(distance);
  else if (arriving && tick !== previous && distance !== arrivalDistance(previous))
    camera.zoomTo(distance, 'instant');
  return null;
}

/** Animate locally. Save progress roughly once per second and exactly on pause or seek,
 * without rerunning the whole viewer for every frame of the wave. */
function player(context: Context, host: LayerHost<'holdPoint'>, back: () => void) {
  let position = 0;
  let saved = 0;
  const view = layout(context, host, seek, toggle);
  const loop = animationLoop((dt) => {
    position = Math.min(ECHO, position + Math.min(dt, 0.25) * 20);
    draw(position < ECHO);
  }, 1 / 30);
  let previous = MAGNETAR_START;
  function draw(playing: boolean, recenter = false) {
    const tick = Math.round(position);
    if (!playing) loop.stop();
    const crossing = follow(context.camera, tick, previous, recenter);
    previous = tick;
    view.draw(flareMoment(tick), playing);
    if (crossing || (tick !== saved && (!playing || tick - saved >= 20))) {
      saved = tick;
      context.change((state) => ({
        ...state,
        flare: tick,
        camera: crossing ?? state.camera,
      }));
      if (crossing) context.camera.setCamera(crossing);
    }
  }
  function seek(tick: number, recenter = false) {
    view.read(false);
    position = tick;
    draw(false, recenter);
  }
  function toggle(playing: boolean) {
    if (playing) {
      view.read(false);
      if (position >= ECHO) seek(MAGNETAR_START);
      loop.start();
    }
    draw(playing);
  }
  const visibility = () => {
    if (document.hidden) toggle(false);
  };
  function escape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    event.stopImmediatePropagation();
    event.preventDefault();
    if (view.reading()) view.read(false);
    else back();
  }
  function close() {
    if (view.journey.hidden === true) return;
    loop.stop();
    document.removeEventListener('visibilitychange', visibility);
    view.read(false);
    document.removeEventListener('keydown', escape, true);
    view.journey.hidden = true;
    view.release();
  }
  return {
    show(tick: number) {
      if (view.journey.hidden === true) {
        previous = tick;
        view.journey.hidden = false;
        document.addEventListener('keydown', escape, true);
        view.transport.play.focus({ preventScroll: true });
        document.addEventListener('visibilitychange', visibility);
      } else if (tick === saved) return;
      saved = tick;
      seek(tick);
    },
    close,
    dispose() {
      close();
      view.journey.remove();
    },
  };
}

export function flareJourney(
  context: Context,
  back: () => void,
): LayerFactory<number | null, 'holdPoint'> {
  return needing(['holdPoint'], (host) => {
    let journey: ReturnType<typeof player> | undefined;
    return {
      update(tick) {
        if (tick === null) journey?.close();
        else (journey ??= player(context, host, back)).show(tick);
      },
      dispose() {
        journey?.dispose();
      },
    };
  });
}

/** The point owns the playback clock. A jump on the zoom rail or to another
 * destination can end a visit without going through the Back button. */
export function visitFlare(context: Context, back: () => void): (state: ViewState) => boolean {
  const layer = context.globe.addLayer(flareJourney(context, back));
  return (state) => {
    const visiting =
      state.galactic === 'flare' &&
      state.mode === 'globe' &&
      state.focus === 'earth' &&
      state.view === 'free' &&
      state.on === null;
    layer.update(visiting ? (state.flare ?? MAGNETAR_START) : null);
    if (!visiting && state.flare !== null) {
      queueMicrotask(() => {
        context.change((now) =>
          now.flare === state.flare && now.galactic === state.galactic
            ? { ...now, flare: null }
            : now,
        );
      });
    }
    return visiting;
  };
}
