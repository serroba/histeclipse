// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { DESTINATIONS } from '../../explore/destinations';
import { parseViewState } from '../../state/url';
import type { Investigation } from '../../state/viewState';
import { mountExplore } from '.';

function setup() {
  const query = vi.fn<(change: (current: string) => string) => void>();
  const investigation = vi.fn<(input: Investigation) => void>();
  const exoplanets = vi.fn();
  const cosmos = vi.fn();
  const part = mountExplore({
    insideEarth: vi.fn(),
    pick: vi.fn(),
    opener: { anchor: vi.fn(), query },
    search: { open: vi.fn() },
    famous: document.createElement('button'),
    animals: { button: document.createElement('button'), storyLayers: ['feathers'] },
    tree: { openTreeAt: vi.fn() },
    investigation,
    exoplanets,
    cosmos,
  });
  document.body.replaceChildren(part.button, ...part.dialogs);
  const next = (text: string) => {
    part.discover(text)[0]?.open();
    const change = query.mock.lastCall?.[0];
    return new URLSearchParams(change?.('t=2026-01-01T12:00Z&life=mammals:1:2&layers=feathers'));
  };
  return { part, find: part.discover, next, investigation, exoplanets, cosmos };
}

it('opens every named Explore destination and keeps layers separate from dated journeys', () => {
  const { part, find, next, exoplanets, cosmos } = setup();
  for (const item of DESTINATIONS) expect(next(item.label).get('explore')).toBe(item.id);
  part.button.click();
  const fossil = next('Tyrannosaurus');
  expect(part.dialog.open).toBe(false);
  expect(fossil.get('finds')).toBe('dinosaurs:38613');
  expect(fossil.has('life')).toBe(false);
  expect(find('why did the dinosaurs die out?')[0]?.label).toContain('T. rex');
  expect(find('dinosaurs')[0]?.label).toContain('T. rex');
  expect(find('How do the continents move?')[0]?.label).toBe('Moving continents');
  expect(find('T rex')[0]?.detail).toBe('70 million years ago');
  expect(find('Chicxulub')[0]?.detail).toBe('66 million years ago');
  expect(next('Chicxulub').get('ma')).toBe('66');
  expect(next('Mass extinctions').get('ma')).toBe('251.9');
  expect(find('ozone hole')).toHaveLength(1);
  find('exoplanets')[0]?.open();
  expect(exoplanets).toHaveBeenCalledOnce();
  find('cosmic expansion')[0]?.open();
  expect(cosmos).toHaveBeenCalledOnce();
  find('cosmic web')[0]?.open();
  expect(cosmos).toHaveBeenLastCalledWith('desi');
});

it('keeps the return to a fossil on a restored impact and releases it when changing subjects', () => {
  const { next, part } = setup();
  const show = (name: string) => {
    part.show(parseViewState(next(name).toString(), new Date()).state);
  };
  const journey = part.context.querySelector<HTMLElement>('.dinosaur-journey');
  history.replaceState({ fromFossil: true, choiceReturn: 17 }, '');
  try {
    show('Chicxulub');
    expect(journey?.hidden).toBe(false);
    expect(journey?.textContent).toContain('Back to fossil');
    show('Mass extinctions');
    expect(journey?.hidden).toBe(true);
  } finally {
    history.replaceState(null, '');
  }
});

it('offers the paired skies, the timelines and the tablet through the existing investigation views', () => {
  const { find, investigation } = setup();
  expect(find('herod')).toHaveLength(2);
  expect(find('King Herod eclipse')[0]?.label).toContain('Compare');
  find('Herod')[0]?.open();
  find('Passover')[0]?.open();
  find('VAT 4956')[0]?.open();
  find('VAT4956')[1]?.open();
  expect(investigation.mock.calls.map(([{ id, view, chapter }]) => [id, view, chapter])).toEqual([
    ['herod', 'compare', undefined],
    ['herod', 'days', undefined],
    ['jerusalem', 'compare', undefined],
    ['jerusalem', 'evidence', 'tablet'],
  ]);
  expect(find('β Virginis')[0]?.label).toContain('Babylon');
  expect(find('Which eclipse came before Herod’s death?')[0]?.label).toContain('Compare');
});
