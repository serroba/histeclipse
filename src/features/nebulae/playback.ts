import { element } from '../../ui/dom';
import type { Nebula } from './catalogue';
import type { Model } from './scene';
import { stories, evidence, invitations } from './chapters';

function button(text: string) {
  return element('button', { type: 'button' }, text);
}

function track(item: Nebula, last: number) {
  return element('input', {
    type: 'range',
    min: '0',
    max: String(last),
    step: '0.01',
    'aria-label': invitations[item.id],
  });
}

function timeline(item: Nebula, seek: (at: number) => void) {
  const chapters = stories[item.id];
  const last = chapters.length - 1;
  const play = button('Play');
  const slider = track(item, last);
  const title = element('strong');
  const detail = element('p');
  const source = element('a', { target: '_blank', rel: 'noopener noreferrer' }, 'Source ↗');
  let at = 0,
    current = -1,
    frame = 0;
  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    play.textContent = at === last ? 'Replay' : 'Play';
  }
  function render(time: number) {
    at = Math.min(last, time);
    slider.value = String(at);
    const index = Math.floor(at);
    const chapter = chapters[index];
    if (chapter && current !== index) {
      current = index;
      const [label, pace, text] = chapter;
      title.textContent = pace;
      detail.textContent = text;
      source.href = evidence(item, index);
      slider.setAttribute('aria-valuetext', label + ' · ' + pace);
      stops.forEach((stop, i) => {
        stop.setAttribute('aria-pressed', String(i === index));
      });
    }
    seek(at);
  }
  function jump(time: number) {
    render(time);
    pause();
  }
  const stops = chapters.map(([label], i) => {
    const stop = button(label);
    stop.onclick = () => {
      jump(i);
    };
    return stop;
  });
  slider.oninput = () => {
    jump(slider.valueAsNumber);
  };
  function start() {
    if (frame) {
      pause();
      return;
    }
    if (at === last) render(0);
    play.textContent = 'Pause';
    let previous = performance.now();
    function step(now: number) {
      // Do not jump across a chapter on returning to a backgrounded tab.
      render(at + Math.max(0, Math.min(150, now - previous)) / 5500);
      previous = now;
      if (at === last) pause();
      else frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  }
  play.onclick = start;
  const node = element(
    'section',
    { class: 'neb-timeline', 'aria-label': 'Stellar evolution' },
    element('div', { class: 'neb-track' }, play, slider),
    element('div', { class: 'neb-stops' }, ...stops),
    element('div', { class: 'neb-narration', 'aria-live': 'polite' }, source, title, detail),
  );
  jump(0);
  return { node, pause, play, start };
}

/** Keep the original observation mounted, including the photograph's zoom and reading position. */
export function playback(
  dialog: HTMLDialogElement,
  films: HTMLButtonElement,
  get: () => Model | undefined,
): {
  invite: (item: Nebula) => HTMLButtonElement;
  end: () => void;
} {
  let finish: (() => void) | undefined;
  const end = () => {
    finish?.();
  };
  function begin(item: Nebula, open: HTMLButtonElement, motion: ReturnType<Model['animate']>) {
    const bar = timeline(item, motion.seek);
    const back = button('← ' + item.name);
    const tag = element(
      'div',
      { class: 'neb-illustration' },
      '3D illustration · Time and scale vary',
    );
    back.onclick = end;
    films.before(back);
    films.addEventListener('click', bar.pause);
    dialog.classList.add('neb-playing');
    dialog.append(bar.node, tag);
    bar.play.focus();
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) bar.start();
    finish = () => {
      finish = undefined;
      bar.pause();
      films.removeEventListener('click', bar.pause);
      back.remove();
      bar.node.remove();
      tag.remove();
      dialog.classList.remove('neb-playing');
      motion.end();
      open.focus({ preventScroll: true });
    };
  }
  dialog.addEventListener('cancel', (event) => {
    if (!finish || event.defaultPrevented) return;
    event.preventDefault();
    end();
  });
  function invite(item: Nebula) {
    dialog.querySelector('.neb-watch')?.remove();
    const open = button(invitations[item.id]);
    films.before(open);
    open.setAttribute('aria-label', 'Watch ' + invitations[item.id].toLowerCase() + ' in 3D');
    open.hidden = true;
    open.className = 'neb-watch';
    open.onclick = () => {
      const model = get();
      if (!model || finish || dialog.classList.contains('neb-passage')) return;
      open.disabled = true;
      void import('./evolution').then(
        ({ animation }) => {
          open.disabled = false;
          if (
            open.isConnected &&
            !dialog.querySelector('.neb-films') &&
            model === get() &&
            !finish &&
            !dialog.classList.contains('neb-passage')
          )
            begin(item, open, model.animate(animation));
        },
        () => {
          open.textContent = 'Retry animation';
          open.removeAttribute('aria-label');
          open.disabled = false;
        },
      );
    };
    return open;
  }
  return { invite, end };
}
