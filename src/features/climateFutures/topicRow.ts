/**
 * The topics of the year ahead, in a row (#2404): a tap shows one in place of the one open. It
 * looks and works as the maps' row on the years' bar does. Where the row is longer than its
 * room, on a phone, it scrolls sideways and keeps the open topic in view, as the Galaxy's does.
 */

import { element } from '../../ui/dom';
import { keepInRow } from '../../ui/keepInRow';
import { TOPICS, type Asked, type TopicId } from './topics';
import './topicRow.css';

export function topicRow(pick: (topic: TopicId) => void): {
  readonly root: HTMLElement;
  /** Mark the one open, and bring it into view. */
  mark(topic: TopicId): void;
} {
  const buttons = TOPICS.map(({ id, name }) => {
    const button = element('button', { type: 'button', 'aria-pressed': 'false' }, name);
    button.addEventListener('click', () => {
      pick(id);
    });
    return { id, button };
  });
  const root = element(
    'div',
    { class: 'topic-row', role: 'group', 'aria-label': 'Topics' },
    ...buttons.map(({ button }) => button),
  );
  return {
    root,
    mark(topic) {
      for (const { id, button } of buttons)
        button.setAttribute('aria-pressed', String(id === topic));
      keepInRow(root, buttons.find(({ id }) => id === topic)?.button);
    },
  };
}

/** What a topic answers, at its head. */
export function topicHead({ asks }: Asked): HTMLElement {
  return element('h3', { class: 'topic-asks' }, asks);
}

/** The questions the place leads on to: each opens the topic that answers it. */
export function topicLeads(topics: readonly Asked[], pick: (topic: TopicId) => void): HTMLElement {
  return element(
    'div',
    { class: 'topic-leads', role: 'group', 'aria-label': 'More about this place' },
    ...topics.map(({ id, name, asks, holds }) => {
      const lead = element(
        'button',
        { type: 'button' },
        element('strong', {}, asks),
        element('span', {}, `${name} · ${holds}`),
      );
      lead.addEventListener('click', () => {
        pick(id);
      });
      return lead;
    }),
  );
}
