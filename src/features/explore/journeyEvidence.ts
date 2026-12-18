import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { eventVignette } from '../../ui/eventVignette';
import { cardFacts, cardLinks, type MarkerCardContent } from '../../ui/markerCard';

function heading(title: string, sources: HTMLElement[]) {
  const row = element('header', {}, element('h2', { id: 'journey-evidence-title' }, title));
  const first = sources[0]?.querySelector('a');
  if (first) {
    const jump = element('button', { type: 'button' }, 'Sources ↓');
    jump.addEventListener('click', () => {
      first.focus();
    });
    row.append(jump);
  }
  return row;
}

/** A disclosure in the journey itself. The map and its clock remain interactive. */
export function journeyEvidence(request: () => void): {
  button: HTMLButtonElement;
  section: HTMLElement;
  show: (card: MarkerCardContent) => void;
  reset: () => void;
} {
  const section = element('section', {
    id: 'journey-evidence',
    class: 'journey-evidence',
    'aria-labelledby': 'journey-evidence-title',
    'aria-live': 'off',
    tabindex: '0',
    hidden: '',
  });
  const button = element(
    'button',
    {
      type: 'button',
      class: 'explore-fit',
      'aria-controls': section.id,
      'aria-expanded': 'false',
    },
    'Evidence',
  );
  function reset() {
    if (section.hidden === true) return;
    section.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    section.replaceChildren();
  }
  button.addEventListener('click', () => {
    if (section.hidden === true) request();
    else reset();
  });
  section.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    reset();
    button.focus();
  });
  return {
    button,
    section,
    reset,
    show({ title, facts, links, note, vignette }) {
      if (button.hidden === true) return;
      const sources = cardLinks(links);
      section.replaceChildren(
        heading(title, sources),
        cardFacts(facts),
        ...sources,
        ...(note === undefined ? [] : [citedParagraph(note)]),
        ...(vignette ? [eventVignette(vignette)] : []),
      );
      section.scrollTop = 0;
      section.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      section.focus({ preventScroll: true });
    },
  };
}
