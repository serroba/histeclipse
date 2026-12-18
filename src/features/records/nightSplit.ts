import { element } from '../../ui/dom';
import { action } from './guide';
import type { Pane } from './nightViews';
import './nightSplit.css';

/** A single position drives both WebGL viewport sizes. Keep each sky mounted and
 * its clock running even at the ends so the other night can slide back in. */
export function nightSplit(
  fields: HTMLElement,
  views: Pane[],
  year?: HTMLSelectElement,
): () => void {
  const grip = divider();
  const picks = views.map((view) => {
    const pick = action('', () => {
      travel(position === edge(view) ? 50 : edge(view));
    });
    pick.className = 'night-pick';
    view.date.replaceWith(pick);
    pick.append(view.date);
    return pick;
  });
  function edge(view: Pane) {
    return view.year === 4 ? 100 : 0;
  }
  let position = 50,
    flight = 0;
  function move(value: number) {
    position = Math.max(0, Math.min(100, value));
    fields.classList.toggle('one-night', position === 0 || position === 100);
    fields.style.setProperty('--split', String(position) + '%');
    grip.setAttribute('aria-valuenow', String(Math.round(position)));
    grip.setAttribute(
      'aria-valuetext',
      String(Math.round(position)) +
        '% for 4 BCE, ' +
        String(Math.round(100 - position)) +
        '% for 1 BCE',
    );
    views.forEach((view, i) => {
      const full = position === edge(view);
      view.root.inert = position === 100 - edge(view);
      picks[i]?.setAttribute('aria-pressed', String(full));
      picks[i]?.setAttribute(
        'title',
        full ? 'Compare both nights' : 'Expand ' + String(view.year) + ' BCE',
      );
      if (full && year) year.value = String(view.year);
    });
  }
  function stop() {
    cancelAnimationFrame(flight);
  }
  function travel(target: number) {
    stop();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      move(target);
      return;
    }
    const from = position,
      start = performance.now();
    function step(now: number) {
      const t = Math.max(0, Math.min(1, (now - start) / 680));
      move(t === 1 ? target : from + (target - from) * t * t * (3 - 2 * t));
      if (t < 1) flight = requestAnimationFrame(step);
    }
    flight = requestAnimationFrame(step);
  }
  year?.addEventListener('change', () => {
    if (position === 0 || position === 100) travel(year.value === '4' ? 100 : 0);
  });
  fields.append(grip);
  move(50);
  dragSplit(grip, fields, () => position, stop, move, travel);
  return stop;
}

function dragSplit(
  grip: HTMLElement,
  fields: HTMLElement,
  current: () => number,
  stop: () => void,
  move: (value: number) => void,
  travel: (target: number) => void,
) {
  let drag: { id: number; x: number; start: number } | undefined;
  grip.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    stop();
    grip.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, start: current() };
  });
  grip.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    move(drag.start + (100 * (e.clientX - drag.x)) / Math.max(fields.clientWidth, 1));
  });
  grip.addEventListener('lostpointercapture', () => {
    drag = undefined;
  });
  grip.addEventListener('dblclick', () => {
    travel(50);
  });
  grip.addEventListener('keydown', (e) => {
    const targets: Record<string, number> = {
      ArrowLeft: current() - 5,
      ArrowRight: current() + 5,
      Home: 0,
      End: 100,
      Enter: 50,
      ' ': 50,
    };
    const target = targets[e.key];
    if (target === undefined) return;
    e.preventDefault();
    if (e.key.startsWith('Arrow')) {
      stop();
      move(target);
    } else travel(target);
  });
}

function divider() {
  return element(
    'div',
    {
      class: 'night-split',
      tabindex: '0',
      role: 'separator',
      'aria-orientation': 'vertical',
      'aria-label': 'Space for 4 BCE',
      'aria-valuemin': '0',
      'aria-valuemax': '100',
      title: 'Drag to compare nights. Double-click to centre.',
    },
    element('span', { 'aria-hidden': 'true' }, '‹ ›'),
  );
}
