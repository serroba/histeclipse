import { loadSky } from '../../data/sky';
import { zoomLook } from '../../sky/look';
import type { SkyLook } from '../../state/viewState';
import type { TabletSky } from '../../tablets/tabletSky';
import { julianDayNumber } from '../../time/julianDay';
import { element } from '../../ui/dom';
import type { PartContext } from '../part';
import type { Journey } from './journey';
import { action } from './guide';
import { eclipseFrame, eclipseNight, JERUSALEM, MAXIMA } from './herod';
import { elapsed, menu, playback } from './nightPlayer';
import { pane, linkInput, type Pane } from './nightViews';

const HALF = 180;
function controls() {
  const mode = menu('Synchronise by', [
    ['peak', 'Eclipse maximum'],
    ['sunset', 'Time since sunset'],
  ]);
  const rate = menu('Playback speed', [
    ['1', '1 min/s'],
    ['5', '5 min/s'],
    ['20', '20 min/s'],
    ['60', '1 hour/s'],
  ]);
  rate.value = '5';
  const time = element('span');
  const slider = element('input', {
    type: 'range',
    min: '0',
    step: '1',
    'aria-label': 'Eclipse timeline',
  });
  const transport = element('div', { class: 'night-row' });
  const fields = element('div', { class: 'night-fields' });
  const tools = element('div', { class: 'night-tools' });
  const hint = element('div', { class: 'night-eclipse-hint' });
  const top = element('div', { class: 'night-top' }, mode);
  const dialog = element(
    'section',
    { class: 'night-player eclipse-player', 'aria-label': 'Eclipses over Jerusalem' },
    fields,
    top,
    tools,
    element(
      'div',
      { class: 'night-dock' },
      element(
        'div',
        { class: 'night-readout' },
        time,
        element('small', {}, 'Local mean solar time'),
      ),
      slider,
      transport,
    ),
  );
  top.append(hint);
  return { dialog, mode, rate, slider, transport, time, fields, tools, hint };
}

function render(view: Pane, frame: ReturnType<typeof eclipseFrame>, follow: boolean) {
  const { moon, moment, date, time, phase, magnitude } = frame;
  if (follow) {
    view.look = { ...view.look, azimuth: moon.azimuth, altitude: Math.max(0, moon.altitude) };
    view.scene.setLook(view.look);
  }
  view.scene.setMoment(moment);
  view.date.textContent = date;
  view.reading.textContent = time + ' · Altitude ' + moon.altitude.toFixed(1) + '°';
  view.status.textContent = moon.altitude < 0 ? 'Moon below horizon' : phase;
  view.gap.textContent =
    moon.altitude < 0
      ? 'Not visible'
      : magnitude >= 1
        ? 'Entire Moon in Earth’s dark shadow'
        : magnitude > 0
          ? String(Math.round(magnitude * 100)) + '% of diameter in dark shadow'
          : phase === 'Penumbral eclipse'
            ? 'Faint outer shadow'
            : 'No eclipse';
}

function cameras(views: Pane[], tools: HTMLElement, refresh: () => void) {
  let follow = true;
  let flight = 0;
  function stop() {
    cancelAnimationFrame(flight);
  }
  function travel(target: number) {
    const start = views[0]?.look.fov ?? target;
    if (start === target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      centre(target);
      return;
    }
    centre(start);
    const began = performance.now();
    function step(now: number) {
      const t = Math.min(1, Math.max(0, (now - began) / 950));
      // A constant ratio of angular scales makes the last degrees of zoom legible.
      zoom(start * (target / start) ** (t * t * (3 - 2 * t)));
      if (t < 1) flight = requestAnimationFrame(step);
    }
    flight = requestAnimationFrame(step);
  }
  function point(look: SkyLook): void {
    stop();
    follow = false;
    for (const view of views) {
      view.look = look;
      view.scene.setLook(look);
    }
  }
  function zoom(fov: number): void {
    stop();
    for (const view of views) {
      view.look = { ...view.look, fov };
      view.scene.setLook(view.look);
    }
  }
  function centre(fov: number): void {
    follow = true;
    zoom(fov);
    refresh();
  }
  function scale(factor: number): void {
    if (views[0]) zoom(zoomLook(views[0].look, factor).fov);
  }
  for (const view of views)
    linkInput(view, point, zoom, () => {
      centre(1);
    });
  const minus = action('−', () => {
    scale(1.5);
  });
  const plus = action('+', () => {
    scale(1 / 1.5);
  });
  minus.setAttribute('aria-label', 'Zoom out');
  plus.setAttribute('aria-label', 'Zoom in');
  tools.append(
    action('Moon close-up', () => {
      travel(1);
    }),
    action('Wide sky', () => {
      travel(65);
    }),
    minus,
    plus,
  );
  return { following: () => follow, centre, stop };
}

export async function eclipsePlayer(
  context: PartContext,
  model: TabletSky,
  journey?: Journey,
): Promise<(host: HTMLElement) => void> {
  const catalogue = await loadSky(context.base + 'data/sky.json', context.fetchJson);
  const sky = { ...model, place: JERUSALEM };
  const ui = controls();
  const pair = MAXIMA.map((tt, index) => ({
    night: eclipseNight(sky, tt),
    view: pane(index === 0 ? 4 : 1, catalogue, context.base, 'Jerusalem'),
  }));
  const views = pair.map(({ view }) => view);
  ui.fields.append(...views.map((v) => v.root));
  const camera = cameras(views, ui.tools, () => {
    seek(position);
  });
  let position = HALF;
  let end = HALF * 2;
  function seek(minutes: number): void {
    position = Math.min(end, Math.max(0, minutes));
    const aligned = ui.mode.value === 'peak';
    const delta = position - HALF;
    const label = timeLabel(aligned, position, end);
    ui.time.textContent = label;
    ui.slider.value = position === end ? ui.slider.max : String(Math.round(position));
    ui.slider.setAttribute('aria-valuetext', label);
    for (const { night, view } of pair) {
      const ut = julianDayNumber(
        aligned ? night.peak + delta / 1440 : night.sunset + position / 1440,
      );
      render(view, eclipseFrame(sky, context.ephemerides, ut), camera.following());
      journey?.record(view, ut);
    }
  }
  const pause = playback(
    ui,
    seek,
    () => position,
    () => end,
    'Start',
  );
  function change(): void {
    pause();
    const aligned = ui.mode.value === 'peak';
    end = aligned ? HALF * 2 : Math.min(...pair.map((p) => p.night.duration));
    ui.slider.max = String(Math.ceil(end));
    ui.hint.textContent = aligned
      ? 'Choose Start, then Play to watch six hours around each peak.'
      : 'Watch which Moon darkens first after sunset.';
    seek(aligned ? HALF : 0);
  }
  ui.mode.addEventListener('change', change);
  ui.transport.append(
    action('Peak', () => {
      ui.mode.value = 'peak';
      change();
      camera.centre(1);
    }),
  );
  ui.dialog.addEventListener('close', () => {
    camera.stop();
    for (const view of views) view.scene.setVisible(false);
  });
  return (host) => {
    host.replaceChildren(ui.dialog);
    for (const view of views) view.scene.setVisible(true);
    if (!ui.slider.max) {
      change();
      camera.centre(1);
    } else seek(position);
  };
}

function timeLabel(aligned: boolean, position: number, end: number) {
  const delta = position - HALF;
  return aligned
    ? Math.round(delta) === 0
      ? 'Eclipse maximum'
      : String(Math.abs(Math.round(delta))) +
        ' min ' +
        (delta < 0 ? 'before' : 'after') +
        ' maximum'
    : position === end
      ? 'First sunrise'
      : elapsed(position);
}
