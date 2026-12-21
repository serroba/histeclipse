import { destinationsIn, type Topic } from '../../explore/destinations';
import { subjectsIn, type Subject } from '../../explore/subjects';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { destinationTime } from './catalogue';
import type { ExploreActions, ExploreEntry } from './explorePanel';

/** A heading in a topic's list: questions, views or subjects. */
function heading(text: string): HTMLElement {
  return element('li', { class: 'explore-heading' }, element('h3', {}, text));
}

/** A subject: its layer's name, what it shows, and how far its data reaches. */
function subjectRow(subject: Subject, open: () => void): HTMLElement {
  const go = element(
    'button',
    { type: 'button', class: 'explore-subject-go', 'data-layer': subject.layer },
    subject.label,
  );
  go.addEventListener('click', open);
  return element(
    'li',
    { class: 'explore-subject' },
    go,
    element('p', { class: 'explore-about' }, subject.about),
  );
}

// These views already have questions, dates and opening actions in the catalogue.
const STARTS: Record<Topic, readonly string[]> = {
  space: ['eclipse-of-thales', 'moon-landings', 'cosmic-web'],
  earth: ['moving-continents', 'inside-earth'],
  people: ['human-origins', 'states-and-empires', 'jerusalem'],
  climate: ['last-ice-age', 'ozone-hole'],
  life: [],
};

interface TopicPanel {
  open: ExploreActions['onDestination'];
  shut(): void;
  follow(choice: HTMLButtonElement, go: () => void): void;
}

function questionRow(entry: ExploreEntry, question: string, panel: TopicPanel) {
  const hint = 'question-' + entry.id;
  const button = element(
    'button',
    { type: 'button', class: 'explore-start', 'aria-label': question, 'aria-describedby': hint },
    element('span', {}, question, element('small', { id: hint }, entry.action)),
    element('span', { 'aria-hidden': 'true' }, '→'),
  );
  button.addEventListener('click', () => {
    panel.follow(button, entry.open);
  });
  return element('li', {}, button);
}

/** Keep the full description and any other questions with the named view. */
function destinationCard(entry: ExploreEntry, description: string, featured: boolean) {
  const go = element(
    'button',
    { type: 'button', class: 'explore-go', 'data-destination': entry.id },
    entry.label,
  );
  go.addEventListener('click', () => {
    entry.open();
  });
  const card = element(
    'li',
    { class: 'explore-item' },
    go,
    element('p', { class: 'explore-about' }, ...citedText(description)),
  );
  const questions = entry.questions.slice(featured ? 1 : 0);
  for (const question of questions) {
    const ask = element('button', { type: 'button', class: 'explore-question' }, question);
    ask.addEventListener('click', () => {
      entry.open();
    });
    card.append(ask);
  }
  return card;
}

/** Short questions first, then the same views by name and every layer in the topic. */
export function topicItems(
  topic: Topic,
  actions: ExploreActions,
  panel: TopicPanel,
  first: string | null,
): HTMLElement[] {
  const entries = (actions.entries ?? [])
    .filter((entry) => entry.topics.includes(topic))
    .map((entry) => ({
      ...entry,
      open: () => {
        panel.shut();
        entry.open();
      },
    }));
  const destinations = destinationsIn(topic).map((destination) => ({
    ...destination,
    action: destination.label + ' · ' + destinationTime(destination),
    open: () => {
      panel.open(destination);
    },
  }));
  const views: ExploreEntry[] =
    topic === 'people' ? [...entries, ...destinations] : [...destinations, ...entries];
  const ids = new Set([
    first,
    ...STARTS[topic],
    ...entries.filter((entry) => entry.description === undefined).map((entry) => entry.id),
  ]);
  const questions = [...ids].flatMap((id) => {
    const entry = views.find((view) => view.id === id);
    const question = entry?.questions[0];
    return entry && question !== undefined ? [questionRow(entry, question, panel)] : [];
  });
  return [
    ...(questions.length ? [heading('Start with a question'), ...questions] : []),
    heading('Views'),
    ...views.flatMap((entry) =>
      entry.description === undefined
        ? []
        : [destinationCard(entry, entry.description, ids.has(entry.id))],
    ),
    heading('All subjects'),
    ...subjectsIn(topic).map((subject) =>
      subjectRow(subject, () => {
        actions.onSubject?.(subject.layer);
        if (actions.narrow()) panel.shut();
      }),
    ),
  ];
}
