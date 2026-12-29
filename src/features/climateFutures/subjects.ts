/**
 * The subjects with a page of their own (#2404): the warming levels side by side, the coasts and
 * the AMOC. Each was a tab over the panel. Now each is a row in the topic it belongs to. Opened,
 * it has the panel to itself, under its name and the way back to its topic: the globe then shows
 * that subject's map, or none, and the year's other rows would not match it.
 */

import type { ClimateSelection } from '../../state/slices/climate';
import { element } from '../../ui/dom';
import { TOPICS, type TopicId } from './topics';
import './subjects.css';

type Page = ClimateSelection['page'];

/** A page that is one subject's own: every one but the year's. */
export type SubjectPage = Exclude<Page, 'timeline'>;

interface Subject {
  /** The topic its row is in, and its way back. */
  readonly topic: Exclude<TopicId, 'here'>;
  readonly name: string;
  /** The question offered on the row and from the previous subject. */
  readonly asks: string;
}

export const SUBJECTS: Readonly<Record<SubjectPage, Subject>> = {
  map: { topic: 'heat', name: 'Warming levels', asks: 'What changes from 1.5 to 4°C?' },
  coasts: { topic: 'sea', name: 'Coasts', asks: 'Where could the sea reach?' },
  amoc: { topic: 'sea', name: 'AMOC', asks: 'Could the Atlantic current slow down?' },
};

/** Whether a page is a subject's own. */
export function isSubject(page: string | undefined): page is SubjectPage {
  return page !== undefined && Object.hasOwn(SUBJECTS, page);
}

function topicName(id: TopicId): string {
  return TOPICS.find((topic) => topic.id === id)?.name ?? '';
}

/** The subjects' rows, each for the topic it belongs to: a tap opens the subject's page. */
export function subjectLeads(
  open: (page: SubjectPage) => void,
): Readonly<Record<SubjectPage, HTMLButtonElement>> {
  const lead = (page: SubjectPage): HTMLButtonElement => {
    const { name, asks } = SUBJECTS[page];
    const row = element(
      'button',
      { type: 'button', class: 'subject-lead', 'data-subject': page },
      `${name} · ${asks}`,
    );
    row.addEventListener('click', () => {
      open(page);
    });
    return row;
  };
  return { map: lead('map'), coasts: lead('coasts'), amoc: lead('amoc') };
}

/**
 * Over a subject's own page: the way back to its topic, and its name. Hidden on the year's page.
 */
export function subjectHead(leave: (page: SubjectPage) => void): {
  readonly root: HTMLElement;
  readonly back: HTMLButtonElement;
  show(page: Page): void;
} {
  let shown: SubjectPage | null = null;
  const back = element('button', { type: 'button', class: 'subject-back' });
  back.addEventListener('click', () => {
    if (shown !== null) leave(shown);
  });
  const name = element('h3', { class: 'subject-name' });
  const root = element('div', { class: 'subject-head', hidden: '' }, back, name);
  return {
    root,
    back,
    show(page) {
      shown = isSubject(page) ? page : null;
      root.hidden = shown === null;
      if (shown === null) return;
      const subject = SUBJECTS[shown];
      const topic = topicName(subject.topic);
      back.textContent = `‹ ${topic}`;
      back.setAttribute('aria-label', `Back to ${topic}`);
      name.textContent = subject.name;
    },
  };
}
