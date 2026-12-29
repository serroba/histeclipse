/** A way on at the foot of a subject, without opening or loading any of its neighbours. */
import { element } from '../../ui/dom';

function heading(node: HTMLElement): HTMLElement | null {
  return node instanceof HTMLButtonElement ? node : node.querySelector(':scope > summary');
}

/** Follow the order on the page. A missing source can put a row away. */
export function nextSubject(name: string, nodes: readonly HTMLElement[], back: () => void): void {
  nodes.forEach((row, index) => {
    if (!(row instanceof HTMLDetailsElement)) return;
    const rest = nodes.slice(index + 1);
    const next = () => rest.find((node) => node.hidden === false && heading(node) !== null);
    const title = element('strong');
    const action = element(
      'button',
      { type: 'button', class: 'topic-next' },
      element('span', {}, 'Next in ' + name),
      title,
    );
    const returnToTopic = element(
      'button',
      { type: 'button', class: 'topic-return', 'aria-label': 'Topics · Back to ' + name },
      '↑ Topics',
    );
    row.append(element('div', { class: 'topic-steps' }, returnToTopic, action));
    row.addEventListener('toggle', () => {
      if (!row.open) return;
      const target = next();
      action.hidden = !target;
      if (target)
        title.textContent = target.dataset['question'] ?? heading(target)?.textContent ?? '';
    });
    returnToTopic.addEventListener('click', () => {
      row.open = false;
      back();
    });
    action.addEventListener('click', () => {
      const target = next();
      if (!target) return;
      row.open = false;
      if (target instanceof HTMLButtonElement) {
        target.focus({ preventScroll: true });
        target.click();
        return;
      }
      if (target instanceof HTMLDetailsElement) target.open = true;
      const summary = heading(target);
      summary?.focus({ preventScroll: true });
      summary?.scrollIntoView({ block: 'start' });
    });
  });
}
