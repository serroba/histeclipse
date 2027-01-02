import { element } from './dom';
import './storyTreePick.css';

interface Candidate {
  button: HTMLButtonElement;
  distance: number;
  id: string;
  age: string;
}

/** Use the rendered centres. The drawing scales with its container, the buttons do not. */
function candidates(stage: HTMLElement, event: MouseEvent): Candidate[] {
  const touch = 'pointerType' in event && event.pointerType === 'touch';
  const nearby: Candidate[] = [];
  for (const button of stage.querySelectorAll<HTMLButtonElement>('[data-find]')) {
    const id = button.dataset['find'];
    const age = button.dataset['age'];
    if (id === undefined || age === undefined) continue;
    const box = button.getBoundingClientRect();
    const distance = Math.hypot(
      event.clientX - box.left - box.width / 2,
      event.clientY - box.top - box.height / 2,
    );
    if (button === event.target || distance <= (touch ? 22 : box.width / 2)) {
      nearby.push({ button, distance, id, age });
    }
  }
  return nearby.sort((a, b) => a.distance - b.distance);
}

/** Finds too close together to tell apart: their names, in the chart's own place until one is picked. */
function choose(stage: HTMLElement, hits: Candidate[], pick: (id: string) => void): void {
  const back = element('button', { type: 'button', class: 'finds-choose-back' }, '← The chart');
  const list = element('ul');
  const place = element(
    'div',
    { class: 'finds-choose', role: 'group', 'aria-label': 'Choose a find' },
    // Few fit in the chart's place: how many there are to scroll through.
    element('div', { class: 'finds-choose-top' }, back, `${String(hits.length)} finds here`),
    list,
  );
  function close(): void {
    place.remove();
    stage.classList.remove('is-choosing');
  }
  for (const { button, id, age } of hits) {
    const option = element(
      'button',
      { type: 'button', class: 'finds-choose-option' },
      element('span', { class: button.className, 'aria-hidden': 'true' }),
      element('span', {}, button.title),
      element('small', {}, age + ' Ma'),
    );
    option.addEventListener('click', () => {
      close();
      pick(id);
    });
    list.append(element('li', {}, option));
  }
  const leave = (): void => {
    close();
    hits[0]?.button.focus();
  };
  back.addEventListener('click', leave);
  place.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    leave();
  });
  stage.append(place);
  stage.classList.add('is-choosing');
  list.querySelector('button')?.focus({ preventScroll: true });
}

/** Keyboard and assistive clicks already identify a particular find. */
export function bindTreePicks(stage: HTMLElement, pick: (id: string) => void): void {
  stage.addEventListener('click', (event) => {
    if (!(event.target instanceof Element) || event.target.closest('.finds-choose')) return;
    if (event.detail === 0) {
      const id = event.target.getAttribute('data-find');
      if (id !== null) pick(id);
      return;
    }
    const hits = candidates(stage, event);
    const first = hits[0];
    if (!first) return;
    if (hits.length > 1) choose(stage, hits, pick);
    else pick(first.id);
  });
}
