/**
 * The stories told beside the place's evidence, on a shelf (#2394): a card each, with its name
 * and what it answers. A card opens the story's row, as a tap on the row's name does.
 *
 * Where the place is by the Thames, London's plan is the place's to offer: its card stands at
 * the place's top, with the plan's areas as its picture, and says that it is one city's.
 */

import type { ThamesAreas } from '../../data/thamesAreas';
import { element } from '../../ui/dom';
import { thamesPicture } from './thamesPicture';
import './storyShelf.css';

export interface Story {
  readonly name: string;
  /** What it answers, in a line. */
  readonly asks: string;
  /** Open its row, with its name at the top of the panel. */
  readonly open: () => void;
}

function card({ name, asks, open }: Story, ...before: HTMLElement[]): HTMLButtonElement {
  const root = element(
    'button',
    { type: 'button', class: 'story-card' },
    ...before,
    element('strong', {}, name),
    element('span', {}, asks),
  );
  root.addEventListener('click', open);
  return root;
}

export interface ShelfView {
  /** Whether the place is in or beside the plan's areas. */
  readonly beside: boolean;
  /** The plan's areas, once they have loaded. */
  readonly plan: ThamesAreas | null;
}

export function storyShelf(
  stories: readonly Story[],
  /** The one of them a place by the Thames offers itself. */
  london: Story,
): {
  /** The stories' cards, under the place's readings. */
  readonly root: HTMLElement;
  /** London's plan, at the top of a place by the Thames. */
  readonly offer: HTMLElement;
  update(view: ShelfView): void;
} {
  const cards = new Map(stories.map((story) => [story, card(story)]));
  const picture = element('span', { class: 'story-picture' });
  const offer = card(
    {
      ...london,
      asks: 'This place is by the Thames, where one city has planned for a rising sea.',
    },
    picture,
  );
  offer.classList.add('is-offer');
  offer.hidden = true;
  let drawn: ThamesAreas | null = null;
  return {
    root: element(
      'section',
      { class: 'story-shelf', 'aria-label': 'Stories' },
      element('h3', {}, 'Stories'),
      element('div', { class: 'story-cards' }, ...cards.values()),
    ),
    offer,
    update({ beside, plan }) {
      offer.hidden = !beside;
      // Offered once: at the place's top, or among the others.
      const among = cards.get(london);
      if (among) among.hidden = beside;
      if (!beside || plan === null || plan === drawn) return;
      drawn = plan;
      picture.replaceChildren(thamesPicture(plan));
    },
  };
}
