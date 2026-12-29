import type { Snapshot } from './study';
import { changedStudy, type Investigation } from '../../state/investigation';
import { element } from '../../ui/dom';
import { copyFrom } from '../../ui/whySources';
import { action } from './guide';
import { journeyButton } from '../lifeJourney';
import { clockLabel } from '../studyStops';
import { menu } from './nightPlayer';
import type { Change } from './studyCase';
import './studyBar.css';

type View = Investigation['view'];
function shorten(button: HTMLButtonElement, prefix: string) {
  const label = button.textContent;
  button.setAttribute('aria-label', label);
  button.replaceChildren(
    element('span', { class: 'study-prefix' }, prefix),
    label.slice(prefix.length),
  );
}

function navigation(change: Change, leave: () => void, flush: () => void, pause: () => void) {
  const views: [View, string][] = [
    ['observer', 'Sky'],
    ['compare', 'Compare'],
    ['earth', 'Earth'],
    ['days', 'Days to Passover'],
    ['evidence', 'Evidence'],
  ];
  const steps = views.map(([view, label]) => {
    const button = action(label, () => {
      change({ view });
    });
    if (view === 'days') shorten(button, 'Days to ');
    button.dataset['view'] = view;
    return button;
  });
  const buttons = [0, 1].map(() => {
    const button = action('', () => {
      change({ candidate: Number(button.value) });
    });
    return button;
  });
  const world = action('World timeline', leave);
  shorten(world, 'World ');
  const share = action('Copy link', () => {
    flush();
    copyFrom(share, location.href);
  });
  const nav = element(
    'nav',
    { 'aria-label': 'Investigation', class: 'study-nav' },
    ...steps,
    element('div', { class: 'study-years' }, ...buttons),
    world,
    journeyButton(pause),
    share,
  );
  function show({ input, model, frames }: Snapshot) {
    nav.setAttribute('aria-label', model.title);
    steps.forEach((button) => {
      button.hidden = button.dataset['view'] === 'days' && !model.dayTime;
      button.setAttribute('aria-pressed', String(button.dataset['view'] === input.view));
    });
    buttons.forEach((button, i) => {
      const year = frames[i]?.year;
      if (year !== undefined && button.value !== String(year)) {
        button.textContent = String(year) + ' BCE';
        button.value = String(year);
      }
      button.setAttribute('aria-pressed', String(year === input.candidate));
    });
  }
  return { nav, show };
}

function settings(change: Change, select: (name: string) => void) {
  const align = menu('Align nights', [
    ['peak', 'At maximum'],
    ['sunset', 'From sunset'],
  ]);
  align.addEventListener('change', () => {
    const sunset = align.value === 'sunset';
    change({ sunset, minute: sunset ? 0 : 180 });
  });
  const peak = action('Peak', () => {
    change({ sunset: false, minute: 180 });
  });
  const herod = element('div', { class: 'study-options' }, align, peak);
  const night = menu('Nisannu night', [
    ['9', 'Night 9'],
    ['8', 'Night 8'],
  ]);
  night.addEventListener('change', () => {
    change({ reading: night.value === '8' ? 8 : 9 });
  });
  const overlay = action('Tablet', () => {
    change({ overlay: overlay.getAttribute('aria-pressed') !== 'true' });
  });
  overlay.setAttribute('aria-label', 'Show tablet overlay');
  const follow = menu('Centre both skies on', []);
  follow.addEventListener('change', () => {
    select(follow.value);
  });
  const diary = element('div', { class: 'study-options' }, night, overlay, follow);
  function show({ input, frame, model }: Snapshot, target: string) {
    herod.hidden = model.controls !== 'eclipse';
    diary.hidden = model.controls !== 'diary';
    align.value = input.sunset ? 'sunset' : 'peak';
    night.value = String(input.reading);
    overlay.setAttribute('aria-pressed', String(input.overlay !== false));
    follow.hidden = input.view !== 'compare';
    if (frame.reference && !follow.options.length) {
      const bodies = ['Moon', frame.reference.name, ...frame.moment.planets.map((p) => p.name)];
      follow.append(...bodies.map((name) => element('option', { value: name }, name)));
    }
    if (!follow.hidden && !diary.hidden) follow.value = target || 'Moon';
  }
  return { herod, diary, show };
}

function playback(seek: (n: number) => void) {
  const slider = element('input', { type: 'range', min: '0' });
  const speed = menu('Playback speed', [
    ['0.25', '¼×'],
    ['1', '1×'],
    ['3', '3×'],
  ]);
  speed.value = '1';
  const play = action('▶', toggle);
  const direction = action('→', () => {
    rate *= -1;
    direction.textContent = rate > 0 ? '→' : '←';
    direction.setAttribute('aria-pressed', String(rate < 0));
  });
  direction.setAttribute('aria-label', 'Reverse playback');
  const label = element('output');
  const row = element('div', { class: 'study-clock' }, play, direction, slider, label, speed);
  let rate = 1;
  let timer: number | undefined;
  let days = false;
  function stop() {
    window.clearInterval(timer);
    timer = undefined;
    play.textContent = '▶';
    play.setAttribute('aria-label', 'Play');
  }
  function toggle() {
    if (timer !== undefined) {
      stop();
      return;
    }
    let value = Number(slider.value);
    const max = Number(slider.max);
    if (rate > 0 && value >= max) value = 0;
    if (rate < 0 && value <= 0) value = max;
    play.textContent = 'Ⅱ';
    play.setAttribute('aria-label', 'Pause');
    let last = performance.now();
    timer = window.setInterval(() => {
      const now = performance.now();
      value = Math.min(
        max,
        Math.max(0, value + (now - last) * rate * Number(speed.value) * (days ? 0.003 : 0.012)),
      );
      last = now;
      if (!days || Math.floor(value) !== Number(slider.value))
        seek(days ? Math.floor(value) : value);
      if (value === 0 || value >= max) stop();
    }, 100);
  }
  slider.addEventListener('input', () => {
    stop();
    seek(Number(slider.value));
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  stop();
  function show(input: Investigation, duration: number) {
    days = input.view === 'days';
    slider.setAttribute('aria-label', days ? 'Days since eclipse' : 'Time through the night');
    slider.max = String(duration);
    slider.step = days ? '1' : 'any';
    slider.value = String(days ? input.day : input.minute);
    label.textContent = clockLabel(input);
    slider.setAttribute('aria-valuetext', label.textContent);
    speed.title = days
      ? '1× advances three days per second'
      : '1× advances twelve minutes per second';
    row.hidden = input.view === 'guide' || input.view === 'evidence';
  }
  function focusClock() {
    slider.focus();
  }
  return { row, stop, show, focusClock };
}

export function createBar(
  change: Change,
  leave: () => void,
  flush: () => void,
  select: (name: string) => void,
): {
  root: HTMLElement;
  stop: () => void;
  show(snapshot: Snapshot | null, target?: string): void;
  focusClock: () => void;
} {
  let active: Investigation | null = null;
  const clock = playback((n) => {
    change(active?.view === 'days' ? { day: n } : { minute: n });
  });
  const nav = navigation(change, leave, flush, clock.stop);
  const options = settings((patch) => {
    clock.stop();
    change(patch);
  }, select);
  const root = element('div', { class: 'study-bar', hidden: '' }, nav.nav, clock.row);
  clock.row.append(options.herod, options.diary);
  function show(snapshot: Snapshot | null, target = '') {
    const input = snapshot?.input ?? null;
    if (changedStudy(active, input)) clock.stop();
    active = input;
    root.hidden = !input;
    if (!snapshot || !input) return;
    nav.show(snapshot);
    clock.show(input, snapshot.duration);
    options.show(snapshot, target);
    options.herod.hidden ||= input.view === 'days';
  }
  return { root, show, stop: clock.stop, focusClock: clock.focusClock };
}
