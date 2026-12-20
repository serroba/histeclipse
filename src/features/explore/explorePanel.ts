/**
 * Explore (#727): what there is to see, by topic, without choosing a span first: under each topic,
 * Start here (curated destinations) and All subjects (every layer, from its catalogue, #750;
 * docs/navigation.md). Topics are tabs; each lists its destinations with what they show and the
 * questions they answer; picking one opens it. Search, for a named thing, is one step away.
 * Like Layers it leaves the globe in reach, and it takes the same side, so one of them is open
 * at a time.
 */

import {
  CHICXULUB,
  DESTINATIONS,
  destinationsIn,
  TOPICS,
  TYRANNOSAURUS,
  type Destination,
  type Topic,
} from '../../explore/destinations';
import { subjectsIn, type Subject } from '../../explore/subjects';
import type { Discovery } from '../../explore/discoveries';
import type { Layer, Span } from '../../state/viewState';
import { citedText } from '../../ui/citedText';
import { journeyButton } from '../lifeJourney';
import { element } from '../../ui/dom';
import { uiIcon } from '../../ui/icons';
import { wireCatalogue } from './catalogue';
import './explorePanel.css';

const TOPIC_LABELS: Readonly<Record<Topic, string>> = {
  space: 'Space',
  earth: 'Earth',
  life: 'Life',
  people: 'People',
  climate: 'Climate',
};

/** The other panels on Explore's side, closed when it opens. */
const SAME_SIDE = 'dialog.layers-dialog[open]';

export interface ExplorePanel {
  readonly button: HTMLButtonElement;
  readonly dialog: HTMLDialogElement;
  /** Mark the destination the view was arrived at from, if any. */
  render(current: string | null, span?: Span): void;
}

/** An entry that opens a list of its own rather than a view, such as the famous eclipses. */
export interface ExploreEntry {
  readonly id: string;
  readonly topics: readonly Topic[];
  readonly action: string;
  readonly label: string;
  readonly description: string;
  readonly questions: readonly string[];
  /** Direct starting points within this entry, for named searches. */
  readonly shortcuts?: readonly Discovery[];
  readonly open: () => void;
}

export interface ExploreActions {
  readonly onDestination: (destination: Destination) => void;
  /** Entries beside the destinations, each opening a list of its own (#724). */
  readonly entries?: readonly ExploreEntry[];
  /** A subject picked from All subjects: its layer, to turn on and go where it draws (#750). */
  readonly onSubject?: (layer: Layer) => void;
  readonly onSearch: () => void;
  /** Whether the page is narrow, where the panel is a sheet over the globe. */
  readonly narrow: () => boolean;
}

/** A heading in a topic's list: Start here, or All subjects. */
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

function destinationCard(
  destination: Pick<Destination, 'id' | 'label' | 'description' | 'questions'>,
  open: () => void,
): HTMLElement {
  const go = element(
    'button',
    { type: 'button', class: 'explore-go', 'data-destination': destination.id },
    destination.label,
  );
  go.addEventListener('click', open);
  const questions = destination.questions.map((question) => {
    const ask = element('button', { type: 'button', class: 'explore-question' }, question);
    ask.addEventListener('click', open);
    return element('li', {}, ask);
  });
  return element(
    'li',
    { class: 'explore-item' },
    go,
    element('p', { class: 'explore-about' }, ...citedText(destination.description)),
    element(
      'ul',
      { class: 'explore-questions', 'aria-label': 'Questions it answers' },
      ...questions,
    ),
  );
}

/** Where each key moves in the list of topics, from the one at `at`. */
const TOPIC_KEYS: Readonly<Record<string, (at: number) => number>> = {
  ArrowRight: (at) => (at + 1) % TOPICS.length,
  ArrowLeft: (at) => (at + TOPICS.length - 1) % TOPICS.length,
  Home: () => 0,
  End: () => TOPICS.length - 1,
};

interface TopicTabs {
  readonly root: HTMLElement;
  select(topic: Topic): void;
  focus(topic: Topic): void;
}

/** The topics as tabs: a click or the arrow keys pick one. */
function topicTabs(onTopic: (topic: Topic) => void): TopicTabs {
  const root = element('div', { class: 'explore-topics', role: 'tablist', 'aria-label': 'Topics' });
  const tabs = new Map<Topic, HTMLButtonElement>();
  let selected: Topic = 'space';
  for (const each of TOPICS) {
    const tab = element(
      'button',
      {
        type: 'button',
        role: 'tab',
        class: 'explore-topic',
        id: `explore-tab-${each}`,
        'aria-controls': 'explore-list',
      },
      TOPIC_LABELS[each],
    );
    tab.addEventListener('click', () => {
      onTopic(each);
    });
    tabs.set(each, tab);
    root.append(tab);
  }
  root.addEventListener('keydown', (event) => {
    const step = TOPIC_KEYS[event.key];
    const next = step === undefined ? undefined : TOPICS[step(TOPICS.indexOf(selected))];
    if (next === undefined) return;
    event.preventDefault();
    onTopic(next);
    tabs.get(next)?.focus();
  });
  return {
    root,
    select(topic) {
      selected = topic;
      for (const [each, tab] of tabs) {
        tab.setAttribute('aria-selected', String(each === topic));
        tab.tabIndex = each === topic ? 0 : -1;
      }
    },
    focus(topic) {
      tabs.get(topic)?.focus();
    },
  };
}

/** The panel's elements: its button in the header, and the dialog holding the topics. */
function panelElements(topics: HTMLElement) {
  const button = element(
    'button',
    {
      type: 'button',
      class: 'search-open explore-open',
      'aria-haspopup': 'dialog',
      'aria-expanded': 'false',
      'aria-controls': 'explore-panel',
    },
    uiIcon('explore', 16),
    element('span', { class: 'icon-label' }, 'Explore'),
  );
  const close = element(
    'button',
    { type: 'button', class: 'famous-close', 'aria-label': 'Close' },
    '×',
  );
  const list = element('ul', {
    class: 'explore-list',
    role: 'tabpanel',
    id: 'explore-list',
    tabindex: '-1',
  });
  const index = element('button', { type: 'button', class: 'explore-index' }, 'A–Z index');
  const search = element(
    'button',
    { type: 'button', class: 'explore-search', title: 'Search' },
    uiIcon('search', 16),
    element('span', { class: 'visually-hidden' }, 'Search'),
  );
  const dialog = element(
    'dialog',
    {
      id: 'explore-panel',
      class: 'famous-dialog explore-dialog',
      'aria-labelledby': 'explore-title',
    },
    element(
      'header',
      { class: 'famous-header' },
      element('h2', { id: 'explore-title' }, 'Explore'),
      index,
      journeyButton(() => {
        dialog.close();
        button.focus();
      }),
      search,
      close,
    ),
    topics,
    list,
  );
  return { button, close, list, index, search, dialog };
}

/** A topic's list: Start here (destinations and entries), then All subjects. */
function topicItems(
  topic: Topic,
  actions: ExploreActions,
  panel: { open(destination: Destination): void; shut(): void },
): HTMLElement[] {
  const entries = (actions.entries ?? [])
    .filter((entry) => entry.topics.includes(topic))
    .map((entry) =>
      destinationCard(entry, () => {
        panel.shut();
        entry.open();
      }),
    );
  return [
    heading('Start here'),
    ...(topic === 'people' ? entries : []),
    ...destinationsIn(topic).map((destination) =>
      destinationCard(destination, () => {
        panel.open(destination);
      }),
    ),
    ...(topic === 'people' ? [] : entries),
    heading('All subjects'),
    ...subjectsIn(topic).map((subject) =>
      subjectRow(subject, () => {
        actions.onSubject?.(subject.layer);
        if (actions.narrow()) panel.shut();
      }),
    ),
  ];
}

export function createExplorePanel(actions: ExploreActions): ExplorePanel {
  let topic: Topic = 'space';
  let current: string | null = null;
  const tabs = topicTabs((next) => {
    show(next);
  });
  const panel = panelElements(tabs.root);
  const { button, close, list, search, dialog } = panel;
  const catalogue = wireCatalogue(actions, panel, tabs.root, reveal);
  const positions = new Map<Topic, number>();

  function open(destination: Destination): void {
    if (destination === TYRANNOSAURUS || destination === CHICXULUB) shut();
    actions.onDestination(destination);
    if (actions.narrow()) shut();
  }

  function show(next: Topic): void {
    if (list.childElementCount && next === topic) return;
    positions.set(topic, list.scrollTop);
    topic = next;
    tabs.select(topic);
    list.setAttribute('aria-labelledby', `explore-tab-${topic}`);
    list.replaceChildren(...topicItems(topic, actions, { open, shut }));
    list.scrollTop = positions.get(topic) ?? 0;
    mark();
  }

  function mark(): void {
    for (const go of list.querySelectorAll<HTMLElement>('.explore-go')) {
      if (go.dataset['destination'] === current) go.setAttribute('aria-current', 'true');
      else go.removeAttribute('aria-current');
    }
  }

  function shut(): void {
    if (dialog.open) dialog.close();
  }
  function reveal() {
    for (const other of document.querySelectorAll<HTMLDialogElement>(SAME_SIDE)) other.close();
    dialog.show();
    button.setAttribute('aria-expanded', 'true');
  }
  button.addEventListener('click', () => {
    if (dialog.open) {
      shut();
      return;
    }
    reveal();
    if (catalogue.focus()) return;
    // Respect the chosen route into a view listed under more than one topic.
    const at = DESTINATIONS.find((destination) => destination.id === current);
    if (at && !at.topics.includes(topic)) show(at.topics[0] ?? topic);
    tabs.focus(topic);
  });
  close.addEventListener('click', shut);
  search.addEventListener('click', () => {
    shut();
    actions.onSearch();
  });
  dialog.addEventListener('close', () => {
    button.setAttribute('aria-expanded', 'false');
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    shut();
    button.focus();
  });
  show(topic);

  return {
    button,
    dialog,
    render(next, span = 'years') {
      catalogue.update(span);
      if (next === current) return;
      current = next;
      mark();
    },
  };
}
