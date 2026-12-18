import { periodAt, periodShort, periodWords } from '../../deepTime/periods';
import { roundMa } from '../../deepTime/scale';
import { formatMa } from '../../time/format';
import { element } from '../../ui/dom';
import { createPeriodBands } from '../../ui/periodBands';
import { createTransport, type Transport } from '../../ui/transport';
import { playStep } from './lineagesWords';
import './skyClock.css';

function timeline(transport: Transport, jump: (ma: number) => void) {
  const { play, slider } = transport;
  const bands = createPeriodBands(jump, { bandsOnly: true });
  const label = element('span');
  const age = element('strong');
  const when = element('div', { class: 'sky-when' }, label, age);
  const root = element(
    'div',
    { class: 'sky-clock', role: 'group', 'aria-label': '3D tree timeline' },
    play,
    element('div', { class: 'sky-lane' }, when, slider, bands.root),
  );
  transport.join(root);
  let nextReadout = 0;
  let previous = '';
  let previousAge: number | undefined;
  function draw(oldest: number, youngest: number, ma: number, playing: boolean) {
    const period = periodAt(ma);
    const title = period ? periodShort(period) : '';
    transport.render(playing, -ma);
    bands.root.toggleAttribute('hidden', oldest <= youngest);
    if (oldest > youngest) bands.render({ oldest, youngest, ma });
    // The plane and thumb move every frame. Keep numbers readable while playing.
    const now = performance.now();
    if (previous !== title) {
      previous = title;
      label.textContent = title;
    } else if (playing && now < nextReadout) return;
    nextReadout = now + 250;
    const text = ma === 0 ? 'Today' : (playing ? ma.toFixed(1) : String(ma)) + ' Ma';
    if (text !== age.textContent) age.textContent = text;
    if (ma === previousAge) return;
    previousAge = ma;
    slider.setAttribute(
      'aria-valuetext',
      formatMa(ma) + (period ? ' · ' + periodWords(period) : ''),
    );
  }
  return { root, draw };
}

interface SkyClock {
  root: HTMLElement;
  show: (oldest: number, youngest: number, ma: number) => void;
  stop: () => void;
}

/** A local playhead for the tree projected above the globe. Dates published to Earth
 * are rounded for the shared clock, but the animation keeps fractional frame steps. */
export function createSkyClock(onSeek: (ma: number) => void): SkyClock {
  let oldest = 0,
    youngest = 0,
    at = 0,
    frame = 0;
  let last: number | undefined;
  let bounds = '';
  const transport = createTransport(
    {
      play: { className: 'sky-play' },
      slider: { 'aria-label': 'Million years ago', step: 'any' },
      over: true,
    },
    {
      onSlide(value) {
        jump(-value);
      },
      onPlay(play) {
        if (!play) {
          stop();
          return;
        }
        frame = requestAnimationFrame(tick);
        if (at <= youngest) seek(oldest);
        else draw();
      },
    },
  );
  const ui = timeline(transport, jump);
  function draw() {
    ui.draw(oldest, youngest, roundMa(at), frame !== 0);
  }
  function stop() {
    if (!frame) return;
    cancelAnimationFrame(frame);
    frame = 0;
    last = undefined;
    draw();
  }
  function seek(ma: number) {
    at = Math.min(oldest, Math.max(youngest, ma));
    draw();
    onSeek(roundMa(at));
  }
  function jump(ma: number) {
    stop();
    seek(ma);
  }
  function tick(now: number) {
    const elapsed = Math.min(0.1, (now - (last ?? now)) / 1000);
    const next = playStep(at, oldest, youngest, elapsed);
    last = next.playing ? now : undefined;
    frame = next.playing ? requestAnimationFrame(tick) : 0;
    seek(next.at);
  }
  return {
    root: ui.root,
    stop,
    show(first: number, end: number, ma: number) {
      const range = String(first) + '/' + String(end);
      // A visit can start outside this family's range. Keep that extra span
      // stable during playback, even as the shared clock echoes each seek.
      if (range !== bounds || ma > oldest || ma < youngest) {
        bounds = range;
        oldest = Math.max(first, ma);
        youngest = Math.min(end, ma);
        transport.slider.min = String(-oldest);
        transport.slider.max = String(-youngest);
        transport.play.disabled = transport.slider.disabled = oldest <= youngest;
      }
      if (roundMa(at) !== ma) at = ma;
      draw();
    },
  };
}
