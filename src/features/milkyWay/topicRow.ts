/**
 * The row of topics, the handle of the Galaxy's drawer on a phone (`galaxyTopics.ts`): a tap
 * opens a topic, or closes the one open. Inside the Galaxy it is the one question "Where am I?",
 * and among the measured stars Stars beside it, whose chart lights a kind of them (#2341).
 */

import type { GalaxyTopic } from '../../state/slices/galaxy';
import { element } from '../../ui/dom';
import { DRAWER_TOPICS, type DrawerTopic } from './drawerTopics';
import type { TopicShown } from './topicLight';

function topicButton({ id, label, count }: DrawerTopic): HTMLButtonElement {
  return element(
    'button',
    { type: 'button', 'data-topic': id, 'aria-pressed': 'false' },
    label,
    ...(count === undefined ? [] : [' ', element('b', {}, String(count))]),
  );
}

/** Bring a topic's button into the row's view, where the row is wider than the screen. */
function keepInView(row: HTMLElement, button: HTMLElement | undefined): void {
  if (button === undefined) return;
  const left = button.offsetLeft - 8;
  const right = button.offsetLeft + button.offsetWidth + 8;
  if (left < row.scrollLeft) row.scrollLeft = left;
  else if (right > row.scrollLeft + row.clientWidth) row.scrollLeft = right - row.clientWidth;
}

/** What the row shows: a topic, none (`rest`), or the map; `inside` the Galaxy, the map alone. */
export interface RowMarked {
  readonly topic: TopicShown | null;
  readonly inside: boolean;
  readonly where: boolean;
  /** What a tap found is listed (#2334). */
  readonly here: boolean;
  /** Inside, among the measured stars: Stars is there to open too, for their chart (#2341). */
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
    button.addEventListener('click', () => {
      does.choose(marked().topic === topic.id ? null : topic.id);
    });
    return button;
  });
  // Inside the Galaxy there is no pattern to pick a kind from: the one thing to ask is where.
  const where = element(
    'button',
    { type: 'button', 'data-topic': 'where', 'aria-pressed': 'false', hidden: '' },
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
        button.hidden = inside && !(stars && button.dataset['topic'] === 'stars');
        button.setAttribute('aria-pressed', pressed);
        button.setAttribute('aria-expanded', pressed);
      }
      where.hidden = !inside;
      where.setAttribute('aria-pressed', String(open));
      where.setAttribute('aria-expanded', String(open));
      keepInView(
        root,
        buttons.find((button) => button.dataset['topic'] === topic),
      );
    },
  };
}
