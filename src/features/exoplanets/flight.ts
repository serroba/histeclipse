import type { StarTrack } from '../../ui/starArrival';
import { estimatedStars } from '../../data/starVisits';
import type { StarPoints } from '../../data/nearbyStars';
import { element } from '../../ui/dom';
import { passage, flightRadius } from './passage';
import './flight.css';

interface Target {
  name: string;
  index: number;
  hip: number;
}
const ly = (n: number) => String(Number(n.toPrecision(3))) + ' ly';

function controls({ name, hip }: Target) {
  const canvas = element('canvas', { 'aria-hidden': 'true' });
  const label = element('strong');
  const title = element('div', { class: 'flight-title' });
  const reading = element('span');
  const seek = element('input', {
    type: 'range',
    min: '0',
    max: '1000',
    step: '1',
    value: '0',
    'aria-label': 'Distance from the Sun',
  });
  const pause = element('button', { type: 'button' }, 'Pause');
  const skip = element('button', { type: 'button' }, 'Skip flight');
  const foot = element(
    'div',
    { class: 'flight-controls' },
    element('div', {}, reading, seek),
    pause,
    skip,
  );
  const top = element(
    'div',
    { class: 'flight-caption' },
    title,
    estimatedStars.has(hip)
      ? 'Hipparcos · Approximate distance · J2000'
      : 'Hipparcos · Fixed positions in 2000',
  );
  const root = element(
    'section',
    { class: 'star-flight', 'aria-label': 'Stellar neighbourhood of ' + name },
    canvas,
    top,
    label,
    foot,
  );
  title.textContent = 'Sun → ' + name;
  label.textContent = name;
  return { root, canvas, label, title, reading, seek, pause, skip };
}

/** Reuse the viewer's star buffer. The clock in the sky and the orbital clock
 * never drive this camera. Seeking, skipping and cancelling only move the eye. */
export function flight(
  host: HTMLElement,
  points: StarPoints,
  names: ReadonlyMap<number, string>,
  target: Target,
  arrive: () => void,
  track?: StarTrack,
): () => void {
  const ui = controls(target);
  if (track) {
    ui.canvas.remove();
    const tint = host
      .querySelector<HTMLElement>('.exo-field')
      ?.style.getPropertyValue('--starlight');
    ui.title.textContent = 'Approaching ' + target.name;
    ui.root.classList.add('following');
    ui.seek.setAttribute('aria-label', 'Flight progress');
    return animate(
      host,
      ui,
      {
        draw: (t) => {
          track.draw(t, flightRadius(ui.root.clientWidth, ui.root.clientHeight, t), tint);
        },
      },
      arrive,
    );
  }
  const field = passage(ui.canvas, points, target.index, names);
  if (!field) {
    arrive();
    return ui.root.remove.bind(ui.root);
  }
  return animate(host, ui, field, arrive);
}

function animate(
  host: HTMLElement,
  ui: ReturnType<typeof controls>,
  field: { distance?: number; draw: (fraction: number) => void },
  arrive: () => void,
) {
  const { distance, draw } = field;
  let at = 0;
  let last = 0,
    frame = 0;
  let fallback: number | undefined;
  host.after(ui.root);
  host.inert = true;
  function paint() {
    draw(at);
    const reading =
      distance === undefined
        ? String(Math.round(at * 100)) + '%'
        : ly(distance * at) + ' of ' + ly(distance);
    ui.reading.textContent = reading;
    ui.seek.value = String(Math.round(at * 1000));
    ui.seek.setAttribute('aria-valuetext', reading);
  }
  const observer = new ResizeObserver(paint);
  observer.observe(ui.root);
  function dispose() {
    window.clearTimeout(fallback);
    cancelAnimationFrame(frame);
    observer.disconnect();
    host.inert = false;
    ui.root.remove();
  }
  function finish() {
    cancelAnimationFrame(frame);
    at = 1;
    paint();
    ui.root.inert = true;
    ui.root.addEventListener('transitionend', dispose, { once: true });
    fallback = window.setTimeout(dispose, 800);
    arrive();
  }
  function step(now: number) {
    if (last) at = Math.min(1, at + Math.min(100, now - last) / 3400);
    last = now;
    paint();
    if (at >= 1) finish();
    else frame = requestAnimationFrame(step);
  }
  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    ui.pause.textContent = 'Resume';
  }
  ui.pause.addEventListener('click', () => {
    if (frame) pause();
    else {
      last = 0;
      ui.pause.textContent = 'Pause';
      frame = requestAnimationFrame(step);
    }
  });
  ui.seek.addEventListener('input', () => {
    pause();
    at = Number(ui.seek.value) / 1000;
    paint();
  });
  ui.skip.addEventListener('click', finish);
  paint();
  ui.pause.focus({ preventScroll: true });
  frame = requestAnimationFrame(step);
  return dispose;
}
