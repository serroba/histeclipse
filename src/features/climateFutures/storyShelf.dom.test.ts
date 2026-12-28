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
    expect(shelf.root.getAttribute('aria-label')).toBe('Stories');
    expect(shown()).toEqual(['Heat and work', 'One city’s plan · London', 'What could it cost?']);
    expect(cards()[0]?.textContent).toContain('What does Heat and work tell?');
    cards()[2]?.click();
    expect(opened).toHaveBeenLastCalledWith('What could it cost?');
    // Elsewhere, the place has nothing of its own to offer.
    expect(shelf.offer.hidden).toBe(true);
  });

  it('by the Thames, has the place offer London’s plan, once, as one city’s, to play (#2395)', () => {
    const { opened, play, shelf, shown } = mounted();
    shelf.update({ beside: true, plan: null });
    expect(shelf.offer.hidden).toBe(false);
    expect(shelf.offer.querySelector('strong')?.textContent).toBe('One city’s plan · London');
    expect(shelf.offer.textContent).toContain('where one city has planned for a rising sea');
    expect(shown()).toEqual(['Heat and work', 'What could it cost?']);
    // There the estuary is at hand: the card says that it plays the plan, and does.
    expect(shelf.offer.querySelector('.story-does')?.textContent).toBe('Play its 6 steps');
    shelf.offer.click();
    expect(play).toHaveBeenCalledOnce();
    expect(opened).not.toHaveBeenCalled();
    // Away again, the plan is back among the others, where its card opens its row.
    shelf.update({ beside: false, plan: null });
    expect(shelf.offer.hidden).toBe(true);
    expect(shown()).toHaveLength(3);
    shelf.root.querySelectorAll<HTMLButtonElement>('.story-card')[1]?.click();
    expect(opened).toHaveBeenLastCalledWith('One city’s plan · London');
    expect(play).toHaveBeenCalledOnce();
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
