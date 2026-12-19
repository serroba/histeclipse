import { CMB_AGE, TODAY } from '../../astro/expansion';
import { element } from '../../ui/dom';

export function elapsed(age: number): string {
  if (age < 0.001) return String(Math.round(age * 1_000_000)) + ' thousand years';
  if (age < 1) return String(Math.round(age * 1000)) + ' million years';
  return age.toFixed(2) + ' billion years';
}

// A square-root scale gives early times more space without an abrupt change of speed.
function position(age: number) {
  return Math.sqrt((age - CMB_AGE) / (TODAY - CMB_AGE));
}
function time(fraction: number) {
  return CMB_AGE + (TODAY - CMB_AGE) * fraction ** 2;
}
function button(text: string, click: () => void) {
  const node = element('button', { type: 'button' }, text);
  node.addEventListener('click', click);
  return node;
}
interface Controls {
  age: () => number;
  update: (age: number, commit: boolean) => void;
}
function player({ age, update }: Controls) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    play.textContent = media.matches ? 'Step' : 'Play';
  }
  function pause() {
    if (!frame) return;
    stop();
    update(age(), true);
  }
  function start() {
    if (frame) {
      pause();
      return;
    }
    const from = age() >= TODAY ? 0 : position(age());
    if (media.matches) {
      update(time(Math.min(1, from + 0.025)), true);
      return;
    }
    const started = performance.now();
    let last = -1000;
    let saved = 0;
    function tick(now: number) {
      const t = now - started;
      const next = from + Math.max(0, t) / 24000;
      if (next >= 1) {
        stop();
        update(TODAY, true);
        return;
      }
      if (t - last >= 40) {
        const commit = t - saved >= 1000;
        update(time(next), commit);
        if (commit) saved = t;
        last = t;
      }
      frame = requestAnimationFrame(tick);
    }
    play.textContent = 'Pause';
    frame = requestAnimationFrame(tick);
  }
  const play = button('Play', start);
  stop();
  function motion() {
    pause();
    stop();
  }
  media.addEventListener('change', motion);
  document.addEventListener('visibilitychange', pause);
  return {
    play,
    stop,
    pause,
    dispose: () => {
      stop();
      media.removeEventListener('change', motion);
      document.removeEventListener('visibilitychange', pause);
    },
  };
}

export function clock(
  controls: Controls,
  emission: () => number,
): {
  root: HTMLElement;
  stop: () => void;
  pause: () => void;
  dispose: () => void;
  draw: () => void;
} {
  const { age, update } = controls;
  const playback = player(controls);
  function jump(when: number) {
    playback.stop();
    update(when, true);
  }
  const slider = element('input', {
    type: 'range',
    min: '0',
    max: '10000',
    step: '1',
    'aria-label': 'Cosmic age',
  });
  slider.addEventListener('input', () => {
    playback.stop();
    update(time(slider.valueAsNumber / 10000), false);
  });
  slider.addEventListener('change', () => {
    update(age(), true);
  });
  const value = element('strong');
  const ageLine = element('div', { class: 'cosmos-age' }, 'Age of the universe', value);
  const shortcuts = element(
    'div',
    { class: 'cosmos-stops' },
    button('CMB', () => {
      jump(CMB_AGE);
    }),
    button('Emission', () => {
      jump(emission());
    }),
    button('Today', () => {
      jump(TODAY);
    }),
  );
  const root = element(
    'div',
    { class: 'cosmos-clock' },
    ageLine,
    element('div', { class: 'cosmos-rail' }, playback.play, slider),
    shortcuts,
  );
  return {
    root,
    stop: playback.stop,
    pause: playback.pause,
    dispose: playback.dispose,
    draw() {
      const label = elapsed(age());
      value.textContent = label;
      slider.value = String(Math.round(position(age()) * 10000));
      slider.setAttribute('aria-valuetext', label);
    },
  };
}
