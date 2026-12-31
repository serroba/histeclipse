import { element } from '../../ui/dom';
import type { Nebula } from './catalogue';
import { lives, starNames, lifeSource, type Life, type Ending } from './lives';
import type { Animation } from './evolution';
import type { Model } from './scene';
import { stories, evidence, invitations } from './chapters';

function button(text: string) {
  return element('button', { type: 'button' }, text);
}

function track(name: string, last: number) {
  return element('input', {
    type: 'range',
    min: '0',
    max: String(last),
    step: '0.01',
    'aria-label': name,
  });
}

function timeline(item: Nebula, seek: Animation['seek'], path?: Life, initial = 0) {
  const chapters = path ? lives[path] : stories[item.id];
  const last = chapters.length - 1;
  const play = button('Play');
  const slider = track(path ? starNames[path] : invitations[item.id], last);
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
      source.href = path ? lifeSource(path, index) : evidence(item, index);
      slider.setAttribute('aria-valuetext', label + ' · ' + pace);
      stops.forEach((stop, i) => {
        stop.setAttribute('aria-pressed', String(i === index));
      });
    }
    seek(at, path);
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
  jump(initial);
  return { node, pause, play, start, position: () => at };
}

function illustrationTag() {
  return element('div', { class: 'neb-illustration' }, '3D illustration · Time and scale vary');
}

function autoplay(bar: ReturnType<typeof timeline>) {
  bar.play.focus();
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) bar.start();
}

function endings(select: (path: Life) => void) {
  let choice: Ending = 'massive';
  const neutron = button('Neutron star');
  const hole = button('Black hole');
  const node = element(
    'div',
    { class: 'neb-endings', role: 'group', 'aria-label': 'Massive star ending' },
    'Ending',
    neutron,
    hole,
  );
  neutron.onclick = () => {
    select('massive');
  };
  hole.onclick = () => {
    select('fallback');
  };
  return {
    node,
    choice: () => choice,
    show(path: Life) {
      node.hidden = path === 'sun';
      if (path !== 'sun') choice = path;
      neutron.setAttribute('aria-pressed', String(choice === 'massive'));
      hole.setAttribute('aria-pressed', String(choice === 'fallback'));
    },
  };
}

/** Keep the field's clock paused while comparing the examples. */
function comparison(
  item: Nebula,
  seek: Animation['seek'],
  field: ReturnType<typeof timeline>,
  tag: HTMLElement,
  back: HTMLButtonElement,
  films: HTMLButtonElement,
) {
  const fieldLabel = tag.textContent;
  const open = button('Star lives');
  open.className = 'neb-lives';
  const close = button('← ' + invitations[item.id]);
  const sun = button(starNames.sun);
  const massive = button(starNames.massive);
  films.before(open);
  const ending = endings(select);
  let active: ReturnType<typeof timeline> | undefined;
  function select(path: Life) {
    active?.pause();
    const next = timeline(item, seek, path, active?.position());
    (active ?? field).node.replaceWith(next.node);
    active = next;
    sun.setAttribute('aria-pressed', String(path === 'sun'));
    massive.setAttribute('aria-pressed', String(path !== 'sun'));
    ending.show(path);
    return next;
  }
  function leave() {
    if (!active) return false;
    active.pause();
    active.node.replaceWith(field.node);
    active = undefined;
    for (const control of [close, sun, massive, ending.node]) control.remove();
    back.hidden = open.hidden = films.hidden = false;
    tag.textContent = fieldLabel;
    seek(field.position());
    open.focus();
    return true;
  }
  sun.onclick = () => {
    select('sun');
  };
  massive.onclick = () => {
    select(ending.choice());
  };
  close.onclick = leave;
  open.onclick = () => {
    field.pause();
    back.hidden = open.hidden = films.hidden = true;
    films.before(close, sun, massive);
    tag.textContent = '3D illustration · Time varies · Remnants enlarged';
    tag.closest('dialog')?.querySelector('.neb-stage')?.append(ending.node);
    autoplay(select(item.id === 'pillars' || item.id === 'hh47' ? 'sun' : ending.choice()));
  };
  return {
    leave,
    dispose() {
      active?.pause();
      active?.node.remove();
      for (const control of [close, sun, massive, open, ending.node]) control.remove();
      films.hidden = false;
    },
  };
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
  let finish: ((oneLevel?: boolean) => void) | undefined;
  const end = () => {
    finish?.();
  };
  function begin(item: Nebula, open: HTMLButtonElement, motion: ReturnType<Model['animate']>) {
    const bar = timeline(item, motion.seek);
    const back = button('← ' + item.name);
    const tag = illustrationTag();
    back.onclick = end;
    films.before(back);
    const stars = comparison(item, motion.seek, bar, tag, back, films);
    films.addEventListener('click', bar.pause);
    dialog.classList.add('neb-playing');
    dialog.append(bar.node, tag);
    autoplay(bar);
    finish = (oneLevel = false) => {
      if (oneLevel && stars.leave()) return;
      finish = undefined;
      stars.dispose();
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
    finish(true);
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
