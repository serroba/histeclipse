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

function choose(stage: HTMLElement, hits: Candidate[], pick: (id: string) => void): void {
  const close = element('button', { type: 'button', class: 'finds-choose-cancel' }, 'Cancel');
  const dialog = element(
    'dialog',
    { class: 'finds-choose', 'aria-label': 'Choose a find' },
    element('h3', {}, 'Choose a find'),
  );
  for (const { button, id, age } of hits) {
    const option = element(
      'button',
      { type: 'button', class: 'finds-choose-option' },
      element('span', { class: button.className, 'aria-hidden': 'true' }),
      element('span', {}, button.title),
      element('small', {}, age + ' Ma'),
    );
    option.addEventListener('click', () => {
      dialog.close();
      pick(id);
    });
    dialog.append(option);
  }
  dialog.append(close);
  close.addEventListener('click', () => {
    dialog.close();
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
  });
  stage.append(dialog);
  dialog.showModal();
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
