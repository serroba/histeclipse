// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import file from '../../../public/data/thames-areas.json';
import type { ThamesAreas } from '../../data/thamesAreas';
import { storyShelf, type Story } from './storyShelf';

const plan = file as unknown as ThamesAreas;

function mounted() {
  const opened = vi.fn();
  const story = (name: string): Story => ({
    name,
    asks: `What does ${name} tell?`,
    open: () => {
      opened(name);
    },
  });
  const play = vi.fn();
  const london = { ...story('One city’s plan · London'), does: 'Play its 6 steps', play };
  const shelf = storyShelf([story('Heat and work'), london, story('What could it cost?')], london);
  const cards = () => [...shelf.root.querySelectorAll<HTMLButtonElement>('.story-card')];
  const shown = () =>
    cards()
      .filter((each) => !each.hasAttribute('hidden'))
      .map((each) => each.querySelector('strong')?.textContent);
  return { opened, play, shelf, cards, shown };
}

describe('The stories’ shelf (#2394)', () => {
  it('has a card for each story, with its name and what it answers, that opens it', () => {
    const { opened, shelf, cards, shown } = mounted();
    shelf.update({ beside: false, plan: null });
    // Its page names it (#2404): the shelf has no heading or name of its own.
    expect(shelf.root.querySelector('h3')).toBeNull();
    expect(shelf.root.hasAttribute('aria-label')).toBe(false);
    expect(shown()).toEqual(['Heat and work', 'One city’s plan · London', 'What could it cost?']);
    expect(cards()[0]?.textContent).toContain('What does Heat and work tell?');
    cards()[2]?.click();
    expect(opened).toHaveBeenLastCalledWith('What could it cost?');
    // Elsewhere, the place has nothing of its own to offer.
    expect(shelf.offer.hidden).toBe(true);
  });

  it('by the Thames, has the place offer London’s plan, as one city’s, to play (#2395)', () => {
    const { opened, play, shelf, shown } = mounted();
    shelf.update({ beside: true, plan: null });
    expect(shelf.offer.hidden).toBe(false);
    expect(shelf.offer.querySelector('strong')?.textContent).toBe('One city’s plan · London');
    expect(shelf.offer.textContent).toContain('where one city has planned for a rising sea');
    // The shelf is the stories' own page (#2404): the plan stays among the others there.
    expect(shown()).toHaveLength(3);
    // There the estuary is at hand: the card says that it plays the plan, and does.
    expect(shelf.offer.querySelector('.story-does')?.textContent).toBe('Play its 6 steps');
    shelf.offer.click();
    expect(play).toHaveBeenCalledOnce();
    expect(opened).not.toHaveBeenCalled();
    // Away again, the place has nothing to offer. On the shelf its card opens its row.
    shelf.update({ beside: false, plan: null });
    expect(shelf.offer.hidden).toBe(true);
    expect(shown()).toHaveLength(3);
    shelf.root.querySelectorAll<HTMLButtonElement>('.story-card')[1]?.click();
    expect(opened).toHaveBeenLastCalledWith('One city’s plan · London');
    expect(play).toHaveBeenCalledOnce();
  });

  it('hands the reader back to a story’s card when its row is shut by its name (#2404)', () => {
    const summary = document.createElement('summary');
    const row = document.createElement('details');
    row.append(summary);
    const told = { name: 'Heat and work', asks: 'How much?', open: vi.fn(), row };
    const london = { ...told, name: 'London', does: 'Play', play: vi.fn() };
    const shelf = storyShelf([told], london);
    document.body.replaceChildren(shelf.root, row);
    const [card] = shelf.root.querySelectorAll<HTMLButtonElement>('.story-card');
    // A tap on the name of a shut row opens it: the reader stays there.
    summary.dispatchEvent(new Event('click'));
    expect(document.activeElement).not.toBe(card);
    row.open = true;
    summary.dispatchEvent(new Event('click'));
    expect(document.activeElement).toBe(card);
    // The place's offer plays the plan, and has no row to come back from.
    expect(document.activeElement).not.toBe(shelf.offer);
  });

  it('draws the plan’s areas as the card’s picture once they have loaded, and once', () => {
    const { shelf } = mounted();
    const picture = () => shelf.offer.querySelector('.thames-picture');
    shelf.update({ beside: true, plan: null });
    expect(picture()).toBeNull();
    shelf.update({ beside: true, plan });
    const drawn = picture();
    expect(drawn?.querySelectorAll('path')).toHaveLength(23);
    shelf.update({ beside: true, plan });
    expect(picture()).toBe(drawn);
    // Loaded for the row elsewhere, they are not drawn where the card is not shown.
    const { shelf: other } = mounted();
    other.update({ beside: false, plan });
    expect(other.offer.querySelector('.thames-picture')).toBeNull();
  });
});
