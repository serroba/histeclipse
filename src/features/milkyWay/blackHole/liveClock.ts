/**
 * The clock of a close-up that runs by itself. There is nothing to play: the gas moves as long as
 * the reader looks, and one line says how fast time passes there. Pressing it stops time, for
 * anyone who would rather have it still.
 */

import { element } from '../../../ui/dom';
import { animationLoop } from '../../../util/animationLoop';
import { passing } from './words';

export interface LiveClock {
  readonly node: HTMLElement;
  /** Let this many seconds pass there in one watched, from now on. */
  readonly pace: (speed: number) => void;
  /** Let time run, unless motion is to be kept still. */
  readonly begin: () => void;
  /** Keep the reader’s play/pause choice while another view covers this one. */
  readonly covered: (hidden: boolean) => void;
  readonly stop: () => void;
}

/** The orbit uses the model time. Jet highlights use seconds watched so they remain
 * visible even at the fastest clock speed. Both stop when the reader pauses. */
export function liveClock(
  days: number,
  moved: (turns: number, watched: number) => void,
): LiveClock {
  let turns = 0;
  let watched = 0;
  let speed = 1;
  let running = false;
  const [fast, felt] = [element('span'), element('span')];
  const node = element(
    'button',
    { type: 'button', class: 'hole-live', 'data-testid': 'hole-live' },
    fast,
    felt,
  );
  function say() {
    const [first, second] = running
      ? passing(speed)
      : (['Time stopped', 'Press to let it run'] as const);
    if (fast.textContent !== first) fast.textContent = first;
    if (felt.textContent !== second) felt.textContent = second;
  }
  const loop = animationLoop((seconds) => {
    const step = Math.min(seconds, 0.2);
    watched += step;
    turns += (step * speed) / (days * 86_400);
    moved(turns, watched);
  }, 1 / 40);
  function set(on: boolean) {
    running = on;
    node.title = running ? 'Stop time' : 'Let time run';
    node.classList.toggle('running', running);
    if (running) loop.start();
    else loop.stop();
    say();
  }
  node.onclick = () => {
    set(!running);
  };
  set(false);
  return {
    node,
    pace(next) {
      speed = next;
      say();
    },
    begin: () => {
      set(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    },
    covered(hidden) {
      if (hidden) loop.stop();
      else if (running) loop.start();
    },
    stop: () => {
      loop.stop();
    },
  };
}
