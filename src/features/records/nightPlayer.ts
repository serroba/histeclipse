import { loadSky } from '../../data/sky';
import type { TabletSky } from '../../tablets/tabletSky';
import { element } from '../../ui/dom';
import type { PartContext } from '../part';
import { action } from './guide';
import { nightViews } from './nightViews';
import './nightPlayer.css';

export interface NightPlayer {
  open(year: number | 'both', eighth: boolean): void;
}
export function menu(
  label: string,
  choices: readonly (readonly [string, string])[],
): HTMLSelectElement {
  return element(
    'select',
    { 'aria-label': label },
    ...choices.map(([value, name]) => element('option', { value }, name)),
  );
}
function tabletGuide(fields: HTMLElement, reading: HTMLElement) {
  const toggle = element('input', { type: 'checkbox', 'aria-label': 'Show tablet overlay' });
  toggle.checked = true;
  toggle.addEventListener('change', () => {
    fields.classList.toggle('hide-tablet', !toggle.checked);
  });
  return element(
    'label',
    { class: 'night-clue' },
    toggle,
    element(
      'span',
      {},
      reading,
      ' — Early evening. Look for the Moon one cubit (2.2°) west of β Virginis.',
      element(
        'small',
        {},
        'The dashed line marks the target. A fit is west of the star and within 2.2° of the line.',
      ),
    ),
  );
}

function controls() {
  const year = menu('Candidate year', [
    ['both', 'Both years'],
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
  const fields = element('div', { class: 'night-fields' });
  const time = element('span');
  const reading = element('b');
  const top = element('div', { class: 'night-top' }, element('b', {}, 'Babylon'), year, day);
  const track = menu('Follow a body', [
    ['', 'Free view'],
    ['Moon', 'Follow Moon'],
    ...['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'].map(
      (name) => [name, 'Follow ' + name] as const,
    ),
  ]);
  const transport = element('div', { class: 'night-row' });
  const dock = element(
    'div',
    { class: 'night-dock' },
    element('div', { class: 'night-readout' }, time, element('small', {}, 'Drag to look around')),
    slider,
    transport,
  );
  const dialog = element(
    'dialog',
    { class: 'night-player', 'aria-label': 'A night in Babylon' },
    top,
    tabletGuide(fields, reading),
    fields,
    dock,
  );
  top.append(
    action('Back to guide', () => {
      dialog.close();
    }),
  );
  return { reading, year, day, rate, slider, fields, track, time, top, transport, dock, dialog };
}
type Controls = ReturnType<typeof controls>;

export function elapsed(minutes: number): string {
  const rounded = Math.round(minutes);
  return (
    String(Math.floor(rounded / 60)) +
    'h ' +
    String(rounded % 60).padStart(2, '0') +
    'm after sunset'
  );
}

function tools(ui: Controls, views: ReturnType<typeof nightViews>): void {
  const minus = action('−', () => {
    views.zoom(1.5);
  });
  const plus = action('+', () => {
    views.zoom(1 / 1.5);
  });
  minus.setAttribute('aria-label', 'Zoom out');
  plus.setAttribute('aria-label', 'Zoom in');
  ui.dock.before(
    element(
      'div',
      { class: 'night-tools' },
      action('Wide sky', () => {
        views.wide();
      }),
      ui.track,
      minus,
      plus,
    ),
  );
}

export function playback(
  ui: Pick<Controls, 'slider' | 'transport' | 'rate'> & { dialog: HTMLElement },
  seek: (value: number) => void,
  position: () => number,
  end: () => number,
  startLabel = 'Sunset',
): () => void {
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
    if (direction > 0 ? next >= end() : next <= 0) pause();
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
    action(startLabel, () => {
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
  const views = nightViews(context, sky, catalogue, ui.fields, ui.track);
  tools(ui, views);
  document.body.append(ui.dialog);
  let duration = 0;
  let minutes = 90;
  const pause = playback(
    ui,
    seek,
    () => minutes,
    () => duration,
  );
  function seek(value: number): void {
    minutes = Math.min(duration, Math.max(0, value));
    views.draw(minutes);
    ui.slider.value = minutes === duration ? ui.slider.max : String(Math.round(minutes));
    const when =
      minutes === 0
        ? 'Sunset'
        : minutes === duration
          ? ui.year.value === 'both'
            ? 'First sunrise'
            : 'Sunrise'
          : elapsed(minutes);
    ui.time.textContent = when;
    ui.slider.setAttribute('aria-valuetext', when);
  }
  function change(): void {
    pause();
    ui.reading.textContent =
      ui.day.value === '8' ? 'Line 3 · Testing night 8 instead of 9' : 'Tablet · Line 3 · Night 9';
    duration = views.change(ui.year.value, ui.day.value === '8');
    ui.slider.max = String(Math.ceil(duration));
    seek(minutes);
  }
  ui.year.addEventListener('change', change);
  ui.day.addEventListener('change', change);
  ui.dialog.addEventListener('close', () => {
    views.close();
  });
  return {
    open(year, eighth) {
      ui.year.value = String(year);
      ui.day.value = eighth ? '8' : '9';
      minutes = 90;
      ui.dialog.showModal();
      change();
      views.focus();
    },
  };
}
