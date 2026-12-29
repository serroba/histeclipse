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
      { type: 'button', class: 'topic-next', hidden: '' },
      element('span', {}, 'Next in ' + name),
      title,
    );
    const returnToTopic = element(
      'button',
      { type: 'button', class: 'topic-return', 'aria-label': 'Topics · Back to ' + name },
      '↑ Topics',
    );
    row.append(element('div', { class: 'topic-steps' }, returnToTopic, action));
    // Evidence can arrive after this row opens. Keep the invitation and its destination together.
    let target: HTMLElement | undefined;
    const offer = () => {
      const available = next();
      if (available === target) return;
      target = available;
      action.hidden = !target;
      if (target)
        title.textContent = target.dataset['question'] ?? heading(target)?.textContent ?? '';
    };
    const availability = new MutationObserver(offer);
    row.addEventListener('toggle', () => {
      availability.disconnect();
      if (!row.open) return;
      offer();
      for (const node of rest) availability.observe(node, { attributeFilter: ['hidden'] });
    });
    returnToTopic.addEventListener('click', () => {
      row.open = false;
      back();
    });
    action.addEventListener('click', () => {
      if (target?.hidden !== false) return;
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
