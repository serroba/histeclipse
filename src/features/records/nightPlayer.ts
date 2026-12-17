import { loadSky } from '../../data/sky';
import { createSkyScene, type SkyScene } from '../../sky/skyScene';
import { dragLook, zoomLook } from '../../sky/look';
import type { SkyLook } from '../../state/viewState';
import type { TabletSky } from '../../tablets/tabletSky';
import { element } from '../../ui/dom';
import type { PartContext } from '../part';
import { action } from './guide';
import { babylonNight, nightFrame, type NightFrame } from './babylonNight';
import './nightPlayer.css';

export interface NightPlayer {
  open(year: number, eighth: boolean): void;
}
function menu(label: string, choices: readonly (readonly [string, string])[]): HTMLSelectElement {
  return element(
    'select',
    { 'aria-label': label },
    ...choices.map(([value, name]) => element('option', { value }, name)),
  );
}
function controls() {
  const year = menu('Candidate year', [
    ['588', '588 BCE'],
    ['568', '568 BCE'],
  ]);
  const day = menu('Nisannu night', [
    ['9', 'Night 9'],
    ['8', 'Night 8'],
  ]);
  const rate = menu('Playback speed', [
    ['5', '5 min/s'],
    ['20', '20 min/s'],
    ['60', '1 hour/s'],
  ]);
  rate.value = '20';
  const slider = element('input', {
    type: 'range',
    min: '0',
    step: '1',
    'aria-label': 'Minutes since sunset',
  });
  const canvas = element('div', {
    class: 'sky night-field',
    tabindex: '0',
    'aria-label':
      'Sky from Babylon. Drag or use arrow keys to look around. Pinch or scroll to zoom.',
  });
  const date = element('strong');
  const time = element('span');
  const offset = element('span');
  const top = element(
    'div',
    { class: 'night-top' },
    element('div', {}, element('b', {}, 'Babylon'), date),
    year,
    day,
  );
  top.append(
    element('small', { class: 'night-tip' }, 'Drag to look around · Pinch or scroll to zoom'),
  );
  const transport = element('div', { class: 'night-row' });
  const dock = element(
    'div',
    { class: 'night-dock' },
    element('div', { class: 'night-readout' }, time, offset),
    slider,
    transport,
  );
  const dialog = element(
    'dialog',
    { class: 'night-player', 'aria-label': 'A night in Babylon' },
    canvas,
    top,
    dock,
  );
  top.append(
    action('Back to guide', () => {
      dialog.close();
    }),
  );
  return { year, day, rate, slider, canvas, date, time, offset, top, transport, dock, dialog };
}
type Controls = ReturnType<typeof controls>;

function elapsed(minutes: number): string {
  const rounded = Math.round(minutes);
  return (
    String(Math.floor(rounded / 60)) +
    'h ' +
    String(rounded % 60).padStart(2, '0') +
    'm after sunset'
  );
}

function camera(scene: SkyScene, ui: Controls) {
  let look: SkyLook = { azimuth: 180, altitude: 45, fov: 36 };
  const follow = action('Follow Moon', () => {
    tracking(!locked);
  });
  const wide = action('Wide sky', () => {
    tracking(false);
    point({ ...look, fov: 90, altitude: 30 });
  });
  let locked = false;
  let current: NightFrame | undefined;
  function point(next: SkyLook): void {
    look = next;
    scene.setLook(look);
  }
  function tracking(on: boolean): void {
    locked = on;
    follow.setAttribute('aria-pressed', String(on));
    if (on && current)
      point({
        azimuth: current.moon.azimuth,
        altitude: Math.max(current.moon.altitude, 3),
        fov: look.fov,
      });
  }
  scene.onLookChange((next) => {
    const moved =
      Math.abs(look.azimuth - next.azimuth) > 0.1 || Math.abs(look.altitude - next.altitude) > 0.1;
    look = next;
    if (moved) tracking(false);
  });
  scene.onTap((tap) => {
    if (!tap) return;
    point({ azimuth: tap.azimuth, altitude: tap.altitude, fov: 12 });
    tracking(tap.body === 'moon');
  });
  ui.canvas.addEventListener('keydown', (event) => {
    const across = Number(event.key === 'ArrowLeft') - Number(event.key === 'ArrowRight');
    const up = Number(event.key === 'ArrowUp') - Number(event.key === 'ArrowDown');
    if (!across && !up) return;
    event.preventDefault();
    tracking(false);
    point(dragLook(look, across * 50, up * 50, 500));
  });
  const zoom = (factor: number) => {
    point(zoomLook(look, factor));
  };
  const minus = action('−', () => {
    zoom(1.5);
  });
  const plus = action('+', () => {
    zoom(1 / 1.5);
  });
  minus.setAttribute('aria-label', 'Zoom out');
  plus.setAttribute('aria-label', 'Zoom in');
  ui.dialog.append(element('div', { class: 'night-tools' }, wide, follow, minus, plus));
  return (frame: NightFrame, reset: boolean) => {
    current = frame;
    scene.setMoment(frame.moment);
    scene.setMarks([frame.moon, frame.star].filter((mark) => mark.altitude >= 0));
    if (reset) look = { ...look, fov: Math.abs(frame.along) > 5 ? 36 : 12 };
    if (reset || locked) tracking(true);
  };
}

function playback(
  ui: Controls,
  seek: (value: number) => void,
  position: () => number,
  end: () => number,
) {
  let frame = 0;
  let previous = 0;
  const play = action('Play', () => {
    if (frame) {
      pause();
      return;
    }
    if (position() >= end() && direction === 1) seek(0);
    if (position() <= 0 && direction === -1) seek(end());
    previous = performance.now();
    play.textContent = 'Pause';
    frame = requestAnimationFrame(tick);
  });
  let direction = 1;
  const reverse = action('Reverse', () => {
    direction = -direction;
    reverse.setAttribute('aria-pressed', String(direction < 0));
  });
  function pause(): void {
    cancelAnimationFrame(frame);
    frame = 0;
    play.textContent = 'Play';
  }
  function tick(now: number): void {
    const seconds = Math.min(0.25, Math.max(0, (now - previous) / 1000));
    previous = now;
    const next = position() + seconds * direction * Number(ui.rate.value);
    seek(next);
    if (next >= end() || next <= 0) pause();
    else frame = requestAnimationFrame(tick);
  }
  ui.slider.addEventListener('input', () => {
    pause();
    seek(ui.slider.valueAsNumber);
  });
  ui.transport.append(
    play,
    reverse,
    ui.rate,
    action('Sunset', () => {
      pause();
      seek(0);
    }),
  );
  ui.dialog.addEventListener('close', () => {
    pause();
    direction = 1;
    reverse.setAttribute('aria-pressed', 'false');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  return pause;
}

export async function createNightPlayer(
  context: PartContext,
  sky: TabletSky,
): Promise<NightPlayer> {
  const catalogue = await loadSky(context.base + 'data/sky.json', context.fetchJson);
  const ui = controls();
  const scene = createSkyScene(ui.canvas, {
    sky: catalogue,
    look: { azimuth: 180, altitude: 45, fov: 36 },
    figures: 'none',
    moonTextureUrl: context.base + 'textures/moon-lroc-1k.jpg',
    pickFigure: () => undefined,
  });
  document.body.append(ui.dialog);
  const draw = camera(scene, ui);
  let night = babylonNight(sky, 588, false);
  let minutes = 90;
  const pause = playback(
    ui,
    seek,
    () => minutes,
    () => night.duration,
  );
  function seek(value: number, reset = false): void {
    minutes = Math.min(night.duration, Math.max(0, value));
    const frame = nightFrame(sky, context.ephemerides, night, minutes);
    draw(frame, reset);
    ui.slider.value = minutes === night.duration ? ui.slider.max : String(Math.round(minutes));
    const when =
      minutes === 0 ? 'Sunset' : minutes === night.duration ? 'Sunrise' : elapsed(minutes);
    ui.time.textContent = when;
    ui.slider.setAttribute('aria-valuetext', when);
    ui.offset.textContent =
      frame.moon.altitude < 0
        ? 'Moon below the horizon'
        : 'Moon ' +
          Math.abs(frame.along).toFixed(2) +
          '° ' +
          (frame.along < 0 ? 'west' : 'east') +
          ' of β Virginis';
  }
  function change(): void {
    pause();
    night = babylonNight(sky, Number(ui.year.value), ui.day.value === '8');
    ui.date.textContent = 'Night of ' + night.date;
    ui.slider.max = String(Math.ceil(night.duration));
    seek(minutes, true);
  }
  ui.year.addEventListener('change', change);
  ui.day.addEventListener('change', change);
  ui.dialog.addEventListener('close', () => {
    scene.setVisible(false);
    scene.setMarks([]);
  });
  const resize = new ResizeObserver(() => {
    scene.setInsets(ui.top.offsetHeight, ui.dock.offsetHeight);
  });
  resize.observe(ui.top);
  resize.observe(ui.dock);
  return {
    open(year, eighth) {
      ui.year.value = String(year);
      ui.day.value = eighth ? '8' : '9';
      minutes = 90;
      ui.dialog.showModal();
      scene.setVisible(true);
      change();
      ui.canvas.focus();
    },
  };
}
