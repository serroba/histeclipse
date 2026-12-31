import { element } from '../../../ui/dom';
import { animationLoop } from '../../../util/animationLoop';
import { type Frame, lastDay, projected, trackAt, visits } from './chandraTrack';
import type { LiveClock } from './liveClock';
import './chandra.css';

const angle = (25.1 * Math.PI) / 180;

function knot(name: string, direction: number) {
  const reading = element('b');
  const length = element('small');
  const node = element('div', { class: 'xray-knot' }, element('span', {}, name, reading, length));
  const coast = element('div', { class: 'xray-coast', 'aria-hidden': 'true' });
  return {
    node,
    coast,
    place(point: Frame['south'], moving: boolean) {
      node.hidden = coast.hidden = point === null;
      if (point === null) return;
      const { distance, flux } = point;
      // Compress the brightness range so the faint June detection remains legible.
      node.style.setProperty('--glow', String((flux / visits[0].south.flux) ** 0.22));
      const offset = -direction * distance;
      node.style.left = `calc(50% + ${String(offset * Math.sin(angle))} * var(--arcsec))`;
      node.style.top = `calc(38% + ${String(offset * Math.cos(angle))} * var(--arcsec))`;
      reading.textContent = moving ? '' : `${distance.toFixed(2)}″`;
      length.textContent = moving ? '' : ' · ' + projected(distance) + ' ly';
      coast.style.height = `calc(${String(point.coast - distance)} * var(--arcsec))`;
      coast.style.transform = `rotate(${direction === 1 ? '-25.1' : '154.9'}deg) translateY(calc(-1 * ${String(distance)} * var(--arcsec)))`;
    },
  };
}

function comparison({ north, south, moving }: Frame): string {
  const key = 'Gold rings mark where the knots would be at their initial apparent speeds.';
  if (moving) return key + ' The purple lights trace estimated positions between visits.';
  const point = south ?? north;
  const gap = projected(point.coast - point.distance);
  return (
    key +
    ` The ${south ? 'southern' : 'northern'} knot trails its ring by about ${gap} light-years.`
  );
}

function sky() {
  const north = knot('North · receding', 1);
  const south = knot('South · approaching', -1);
  const note = element('p', { class: 'xray-note' });
  const story = element('p', { class: 'xray-story' });
  const field = element(
    'div',
    { class: 'xray-field' },
    element('div', { class: 'xray-core' }, element('span', {}, 'MAXI J1820+070')),
    north.node,
    south.node,
    north.coast,
    south.coast,
    element('span', { class: 'xray-scale', title: 'Five arcseconds on the sky' }, '5″'),
    note,
  );
  return {
    field,
    story,
    draw(frame: Frame, compare: boolean) {
      const { here, moving } = frame;
      north.place(frame.north, moving);
      // Only the first southern detection is securely resolved (section 3.3).
      south.node.classList.toggle('resolved', here.day === 0 && !moving);
      south.place(frame.south, moving);
      field.classList.toggle('comparing', compare);
      note.textContent = !moving && !frame.south ? 'South · too faint to detect' : '';
      story.textContent = compare
        ? comparison(frame)
        : moving
          ? 'Between observations, the replay estimates the motion. Distances in light-years show how far the knots appear from the pair across the sky.'
          : here.story;
    },
  };
}

function timeline(seek: (day: number) => void) {
  const current = element('span');
  const status = element('span');
  const slider = element('input', {
    type: 'range',
    min: '0',
    max: String(lastDay),
    'aria-label': 'Days since the first Chandra observation',
  });
  slider.oninput = () => {
    seek(Number(slider.value));
  };
  const marks = visits.map(({ day }) => {
    const mark = element('i');
    mark.style.left = String((100 * day) / lastDay) + '%';
    return mark;
  });
  return {
    node: element(
      'div',
      { class: 'xray-time' },
      current,
      element('div', {}, slider, ...marks),
      status,
    ),
    draw(day: number, moving: boolean) {
      const value = Math.round(day);
      current.textContent = 'Day ' + String(value);
      status.textContent = moving ? 'Interpolated' : 'Observed position';
      slider.value = String(value);
      slider.setAttribute('aria-valuetext', current.textContent + ' · ' + status.textContent);
    },
  };
}

// Hold the measured positions long enough to read. Between stops, advance at
// a constant rate so the last 18 days do not take as long as the preceding 109.
const HOLD = 3.5;
const DAYS_PER_SECOND = 30;

function playback(view: ReturnType<typeof sky>) {
  const play = element('button', { type: 'button' });
  const compare = element('button', { type: 'button', 'aria-pressed': 'false' }, 'Compare speeds');
  let running = false;
  let day = 0;
  let hold = HOLD;
  let comparing = false;
  function seek(value: number) {
    day = value;
    hold = visits.some((visit) => visit.day === day) ? HOLD : 0;
    set(false);
  }
  const line = timeline(seek);
  const stops = visits.map((visit) => {
    const stop = element('button', { type: 'button' }, visit.date);
    stop.onclick = () => {
      seek(visit.day);
    };
    return stop;
  });
  function draw() {
    const frame = trackAt(day);
    stops.forEach((stop, i) => {
      stop.setAttribute('aria-pressed', String(visits[i]?.day === day));
    });
    line.draw(day, frame.moving);
    view.draw(frame, comparing);
  }
  compare.onclick = () => {
    comparing = !comparing;
    compare.setAttribute('aria-pressed', String(comparing));
    draw();
  };
  const loop = animationLoop((seconds) => {
    const step = Math.min(seconds, 0.2);
    if (hold > 0) {
      hold -= step;
      return;
    }
    const target = visits.find((visit) => visit.day > day)?.day ?? lastDay;
    day = Math.min(target, day + step * DAYS_PER_SECOND);
    if (day === target) hold = HOLD;
    if (day === lastDay) set(false);
    else draw();
  });
  function set(on: boolean) {
    running = on;
    play.textContent = on ? 'Pause' : day === lastDay ? 'Replay' : 'Play';
    if (on) loop.start();
    else loop.stop();
    draw();
  }
  play.onclick = () => {
    if (day === lastDay) day = 0;
    set(!running);
  };
  return {
    controls: element('div', { class: 'xray-controls' }, line.node, play, compare, ...stops),
    start() {
      day = 0;
      hold = HOLD;
      set(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    },
    stop: () => {
      loop.stop();
    },
  };
}

export function chandraReplay(
  dialog: HTMLDialogElement,
  header: HTMLElement,
  live: LiveClock,
): { stop: () => void } {
  const view = sky();
  const player = playback(view);
  const toggle = element('button', { type: 'button', 'aria-expanded': 'false' }, 'Chandra X-rays');
  const original = element(
    'a',
    {
      href: 'https://chandra.harvard.edu/photo/2020/maxij1820/animations.html',
      target: '_blank',
      rel: 'noopener',
    },
    'Original footage ↗',
  );
  const panel = element(
    'section',
    { class: 'xray-replay', hidden: '', 'aria-label': 'Chandra observations' },
    element(
      'div',
      { class: 'xray-heading' },
      element('h2', {}, 'Chandra X-rays', element('small', {}, 'Reconstruction · 0.3–8 keV')),
      original,
    ),
    view.field,
    view.story,
    player.controls,
  );
  header.append(toggle);
  dialog.append(panel);
  toggle.onclick = () => {
    const show = panel.hasAttribute('hidden');
    panel.hidden = !show;
    live.covered(show);
    toggle.textContent = show ? 'Back to close-up' : 'Chandra X-rays';
    toggle.setAttribute('aria-expanded', String(show));
    if (show) player.start();
    else player.stop();
  };
  return player;
}
