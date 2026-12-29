/**
 * The row of topics, the handle of the Galaxy's drawer on a phone (`galaxyTopics.ts`): a tap
 * opens a topic, or closes the one open. Inside the Galaxy it is the one question "Where am I?",
 * and among today’s stars the map key, planetary systems and star chart beside it.
 */

import type { GalaxyTopic } from '../../state/slices/galaxy';
import { element } from '../../ui/dom';
import { uiIcon } from '../../ui/icons';
import { keepInRow } from '../../ui/keepInRow';
import { DRAWER_TOPICS, type DrawerTopic } from './drawerTopics';
import type { TopicShown } from './topicLight';

/** The three topics that still have marks to explain among the Sun’s neighbours. */
export function nearbyTopic(
  id: string | null | undefined,
): id is 'stars' | 'planets' | 'black-holes' {
  return id === 'stars' || id === 'planets' || id === 'black-holes';
}

/** Keep the same button and focus when a flight changes which topics fit the scene. */
export function markNearby(button: HTMLButtonElement, nearby: boolean): void {
  const id = button.dataset['topic'];
  button.hidden = nearby && id !== 'where' && !nearbyTopic(id);
  if (button.hasAttribute('data-nearby') === nearby) return;
  button.toggleAttribute('data-nearby', nearby);
  if (id === 'black-holes') {
    const count = button.querySelector('b');
    if (button.firstChild) button.firstChild.textContent = nearby ? 'Map key' : 'Black holes';
    if (count) count.hidden = nearby;
  }
}

function topicButton({ id, label, count }: DrawerTopic): HTMLButtonElement {
  return element(
    'button',
    { type: 'button', 'data-topic': id, 'aria-pressed': 'false' },
    label,
    ...(count === undefined ? [] : [' ', element('b', {}, String(count))]),
  );
}

/** What the row shows: a topic, none (`rest`), or the map. */
export interface RowMarked {
  readonly topic: TopicShown | null;
  readonly inside: boolean;
  readonly where: boolean;
  /** What a tap found is listed (#2334). */
  readonly here: boolean;
  /** Among today’s measured stars, the nearby topics are available. */
  readonly stars: boolean;
}

/** No drawer: nothing of the Galaxy to ask about. */
export const NONE: RowMarked = {
  topic: null,
  inside: false,
  where: false,
  here: false,
  stars: false,
};

/** The row of topics, the drawer's handle: a tap opens one, or closes the one open. */
export function topicRow(
  marked: () => RowMarked,
  does: {
    readonly choose: (topic: GalaxyTopic | null) => void;
    readonly map: (open: boolean) => void;
  },
): { readonly root: HTMLElement; mark(at: RowMarked): void } {
  const buttons = DRAWER_TOPICS.map((topic) => {
    const button = topicButton(topic);
    if (topic.id === 'stars') button.prepend(uiIcon('sky'));
    button.addEventListener('click', () => {
      does.choose(marked().topic === topic.id ? null : topic.id);
    });
    return button;
  });
  // The map is also available in deep time, when there are no present-day topics.
  const where = element(
    'button',
    { type: 'button', 'data-topic': 'where', 'aria-pressed': 'false', hidden: '' },
    uiIcon('place'),
    'Where am I?',
  );
  where.addEventListener('click', () => {
    does.map(!marked().where);
  });
  const root = element(
    'div',
    { class: 'galaxy-topic-row', role: 'group', 'aria-label': 'What to see in the Galaxy' },
    ...buttons,
    where,
  );
  return {
    root,
    /** Mark the one open, and bring it into view. */
    mark({ topic, inside, where: open, stars }: RowMarked): void {
      for (const button of buttons) {
        const pressed = String(button.dataset['topic'] === topic);
        markNearby(button, stars);
        if (inside && !stars) button.hidden = true;
        button.setAttribute('aria-pressed', pressed);
        button.setAttribute('aria-expanded', pressed);
      }
      where.hidden = !inside;
      where.setAttribute('aria-pressed', String(open));
      where.setAttribute('aria-expanded', String(open));
      keepInRow(
        root,
        buttons.find((button) => button.dataset['topic'] === topic),
      );
    },
  };
}
