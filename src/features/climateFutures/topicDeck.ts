/**
 * The year's page, one topic at a time (#2404): the row of topics, and under it the page of the
 * one picked. The place's own page ends in the questions the others answer.
 */

import { nextSubject } from './nextSubject';
import { element } from '../../ui/dom';
import { topicHead, topicLeads, topicRow } from './topicRow';
import { ASKED, FIRST_TOPIC, TOPICS, type TopicId } from './topics';

function pageOf(
  topic: (typeof TOPICS)[number],
  nodes: readonly HTMLElement[],
  pick: (topic: TopicId) => void,
): HTMLElement {
  const named = { class: 'topic-page', 'data-topic': topic.id, 'aria-label': topic.name };
  return topic.id === 'here'
    ? element('section', named, ...nodes, topicLeads(ASKED, pick))
    : element('section', named, topicHead(topic), ...nodes);
}

export function topicDeck(
  holds: Readonly<Record<TopicId, readonly HTMLElement[]>>,
  /** A topic was picked: what it holds is to be brought up to date. */
  picked: (topic: TopicId) => void,
): {
  readonly row: HTMLElement;
  readonly pages: readonly HTMLElement[];
  /** The topic shown. */
  readonly topic: () => TopicId;
  /** Show a topic's page, with the row that names it in view. */
  readonly show: (topic: TopicId) => void;
  /** A shared link or history entry must not create another history entry. */
  readonly restore: (topic: TopicId) => void;
} {
  let shown: TopicId = FIRST_TOPIC;
  const row = topicRow((topic) => {
    show(topic);
  });
  const back = (): void => {
    row.root
      .querySelector<HTMLButtonElement>('[aria-pressed="true"]')
      ?.focus({ preventScroll: true });
    row.root.scrollIntoView({ block: 'nearest' });
  };
  for (const { id, name } of ASKED) nextSubject(name, holds[id], back);
  const pages = new Map(TOPICS.map((topic) => [topic.id, pageOf(topic, holds[topic.id], show)]));
  function mark(): void {
    for (const [id, page] of pages) page.hidden = id !== shown;
    row.mark(shown);
  }
  function restore(topic: TopicId): void {
    if (topic === shown) return;
    const from = pages.get(shown);
    const leaving = from?.contains(document.activeElement);
    shown = topic;
    mark();
    // A lead on Here disappears with its page. Hand focus to the selected topic.
    if (leaving === true) back();
    else row.root.scrollIntoView({ block: 'nearest' });
  }
  function show(topic: TopicId): void {
    if (topic === shown) return;
    restore(topic);
    picked(topic);
  }
  mark();
  return { row: row.root, pages: [...pages.values()], topic: () => shown, show, restore };
}
