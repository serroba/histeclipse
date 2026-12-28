// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { element } from '../../ui/dom';
import { topicDeck } from './topicDeck';
import { TOPICS } from './topics';

function mounted() {
  const picked = vi.fn();
  const part = (name: string) => element('p', { class: 'part' }, name);
  const deck = topicDeck(
    {
      here: [part('readings')],
      heat: [part('heatwaves'), part('the world')],
      water: [part('rain')],
      food: [part('crops')],
      sea: [part('oceans')],
      life: [part('forests')],
      stories: [part('shelf')],
    },
    picked,
  );
  const root = element('div', {}, deck.row, ...deck.pages);
  document.body.replaceChildren(root);
  const shown = () =>
    deck.pages.filter((page) => page.hidden === false).map((page) => page.dataset['topic']);
  const chip = (name: string) =>
    [...deck.row.querySelectorAll('button')].find((each) => each.textContent === name);
  const marked = () =>
    [...deck.row.querySelectorAll('[aria-pressed="true"]')].map((each) => each.textContent);
  return { deck, picked, shown, chip, marked };
}

describe('The year’s page, one topic at a time (#2404)', () => {
  it('opens on the place, with a row of the seven topics that says which is shown', () => {
    const { deck, shown, marked } = mounted();
    expect(deck.row.getAttribute('role')).toBe('group');
    expect(deck.row.getAttribute('aria-label')).toBe('Topics');
    expect([...deck.row.querySelectorAll('button')].map((each) => each.textContent)).toEqual(
      TOPICS.map((topic) => topic.name),
    );
    expect(deck.pages).toHaveLength(7);
    expect(deck.pages.map((page) => page.getAttribute('aria-label'))).toEqual(
      TOPICS.map((topic) => topic.name),
    );
    expect(shown()).toEqual(['here']);
    expect(marked()).toEqual(['Here']);
    expect(deck.topic()).toBe('here');
  });

  it('shows the topic picked in the place of the one open, and says so once', () => {
    const { deck, picked, shown, chip, marked } = mounted();
    chip('Water')?.click();
    expect(shown()).toEqual(['water']);
    expect(marked()).toEqual(['Water']);
    expect(deck.topic()).toBe('water');
    expect(picked).toHaveBeenCalledOnce();
    // The one open, picked again, stays as it is.
    chip('Water')?.click();
    expect(picked).toHaveBeenCalledOnce();
    deck.show('stories');
    expect(shown()).toEqual(['stories']);
    expect(marked()).toEqual(['Stories']);
    expect(picked).toHaveBeenCalledTimes(2);
  });

  it('ends the place’s page with the questions the others answer, each a way in', () => {
    const { deck, shown } = mounted();
    const [here] = deck.pages;
    const leads = [...(here?.querySelectorAll<HTMLButtonElement>('.topic-leads button') ?? [])];
    expect(here?.lastElementChild?.getAttribute('aria-label')).toBe('More about this place');
    expect(leads.map((lead) => lead.querySelector('strong')?.textContent)).toEqual([
      'How hot will days and nights get?',
      'More floods, or more drought?',
      'What happens to harvests and fishing?',
      'How far will the sea rise?',
      'What happens to forests, reefs and wildlife?',
      'What does it mean for people?',
    ]);
    expect(leads[1]?.querySelector('span')?.textContent).toBe(
      'Water · rain, drought, rivers, storms',
    );
    leads[3]?.click();
    expect(shown()).toEqual(['sea']);
    // The topic repeats its question over what it holds.
    const sea = deck.pages.find((page) => page.dataset['topic'] === 'sea');
    expect(sea?.firstElementChild?.textContent).toBe('How far will the sea rise?');
    expect(sea?.querySelector('.part')?.textContent).toBe('oceans');
    expect(here?.querySelector('.topic-asks')).toBeNull();
  });

  it('brings the row back into view for a topic picked from far down the last one', () => {
    const { deck, shown } = mounted();
    const scroll = vi.spyOn(deck.row, 'scrollIntoView').mockImplementation(() => undefined);
    deck.pages[0]?.querySelectorAll<HTMLButtonElement>('.topic-leads button')[2]?.click();
    expect(shown()).toEqual(['food']);
    // Only as far as it takes: in view already, the panel stays where it is.
    expect(scroll).toHaveBeenCalledExactlyOnceWith({ block: 'nearest' });
  });
});
