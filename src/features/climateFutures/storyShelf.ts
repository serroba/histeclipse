/**
 * The stories told beside the place's evidence, on a shelf (#2394): a card each, with its name
 * and what it answers. The shelf is the Stories' page of the year (#2404): a card opens the
 * story's row under it.
 *
 * Where the place is by the Thames, London's plan is the place's to offer: its card stands at
 * the place's top, with the plan's areas as its picture, and says that it is one city's. There
 * the estuary is at hand, and the card plays the plan on it, one step at a time (#2395).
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
  /** Its row, which is in the panel only while it is open (#2404). */
  readonly row?: HTMLDetailsElement;
}

function card({ name, asks, open, row }: Story): HTMLButtonElement {
  const root = element(
    'button',
    { type: 'button', class: 'story-card' },
    element('strong', {}, name),
    element('span', {}, asks),
  );
  root.addEventListener('click', open);
  // Shut by its name, the row is put away: its card is where the reader is again, by keys too.
  row?.querySelector('summary')?.addEventListener('click', () => {
    if (row.open) root.focus();
  });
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
  /**
   * The one of them a place by the Thames offers itself: what its card there says it does, and
   * does (#2395). On the shelf its card opens its row, as the others' do.
   */
  london: Story & { readonly does: string; readonly play: () => void },
): {
  /** The stories' cards, at the head of their page. */
  readonly root: HTMLElement;
  /** London's plan, at the top of a place by the Thames. */
  readonly offer: HTMLElement;
  update(view: ShelfView): void;
} {
  const cards = stories.map((story) => card(story));
  const picture = element('span', { class: 'story-picture' });
  const offer = card({
    name: london.name,
    asks: 'This place is by the Thames, where one city has planned for a rising sea.',
    open: london.play,
  });
  offer.prepend(picture);
  offer.append(element('span', { class: 'story-does' }, london.does));
  offer.classList.add('is-offer');
  offer.hidden = true;
  let drawn: ThamesAreas | null = null;
  return {
    // Its page names it (#2404): the shelf is the cards alone.
    root: element('div', { class: 'story-shelf story-cards' }, ...cards),
    offer,
    update({ beside, plan }) {
      // The shelf is the stories' own page (#2404), so London's card stays among the others.
      offer.hidden = !beside;
      if (!beside || plan === null || plan === drawn) return;
      drawn = plan;
      picture.replaceChildren(thamesPicture(plan));
    },
  };
}
