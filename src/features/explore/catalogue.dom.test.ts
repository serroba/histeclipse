// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { DESTINATIONS } from '../../explore/destinations';
import { LAYERS } from '../../state/viewState';
import { createExplorePanel } from './explorePanel';

afterEach(() => {
  document.body.replaceChildren();
  history.replaceState(null, '');
});

function mount() {
  const destination = vi.fn();
  const layer = vi.fn();
  const study = vi.fn();
  const panel = createExplorePanel({
    onDestination: destination,
    onSubject: layer,
    onSearch: vi.fn(),
    narrow: () => true,
    entries: [
      {
        id: 'diary',
        label: 'Babylonian diary',
        description: 'Look up from Babylon.',
        topics: ['space', 'people'],
        questions: [],
        action: 'Read the diary',
        open: study,
      },
    ],
  });
  document.body.append(panel.button, panel.dialog);
  panel.button.click();
  const get = (selector: string) => {
    const node = panel.dialog.querySelector<HTMLButtonElement>(selector);
    if (!node) throw new Error(selector);
    return node;
  };
  const rows = () => [
    ...panel.dialog.querySelectorAll<HTMLButtonElement>('.catalogue-list button'),
  ];
  function row(prefix: string) {
    const found = rows().find((go) => go.textContent.startsWith(prefix));
    if (!found) throw new Error(prefix);
    return found;
  }
  return { panel, destination, layer, study, rows, row, get, toggle: get('.explore-index') };
}

it('builds the index once on demand, listing every view, specialist and layer exactly once', () => {
  const { panel, rows, toggle, row, destination, layer, study } = mount();
  expect(rows()).toHaveLength(0);
  toggle.click();
  expect(rows()).toHaveLength(DESTINATIONS.length + LAYERS.length + 1);
  const names = rows().map((button) => button.innerText);
  expect(new Set(names).size).toBe(names.length);
  const first = rows()[0];
  expect(row('Moon landings').textContent).toContain('20 July 1969 CE');
  expect(row('Eclipse of Thales').textContent).toContain('28 May 585 BCE');
  expect(row('T. rex').textContent).toContain('70 million years ago');
  expect(row('Mass extinctions').textContent).toContain('Go to 251.9 million years ago');
  const fossil = row('Fossils');
  panel.render(null, 'all');
  expect(row('Fossils')).toBe(fossil);
  expect(fossil.textContent).toContain('Keep current time');
  expect(row('Warming since').textContent).toContain('Return to calendar time');
  // A story of life is named one (#2246).
  expect(row('Feathered animals').textContent).toContain('Story · Keep current time');
  expect(fossil.textContent).toContain('Layer · Keep current time');
  toggle.click();
  panel.render(null, 'years');
  toggle.click();
  expect(rows()[0]).toBe(first);
  expect(fossil.textContent).toContain('Go to 66 million years ago');
  expect(destination).not.toHaveBeenCalled();
  expect(layer).not.toHaveBeenCalled();
  expect(study).not.toHaveBeenCalled();
});

it('keeps each topic position, including a topic shared with the current destination', () => {
  const { panel, get, toggle, study } = mount();
  const list = get('.explore-list');
  list.scrollTop = 110;
  get('#explore-tab-earth').click();
  expect(list.scrollTop).toBe(0);
  list.scrollTop = 58;
  get('#explore-tab-space').click();
  expect(list.scrollTop).toBe(110);
  expect(get('[data-destination="diary"]')).toBeDefined();
  get('#explore-tab-earth').click();
  get('[data-destination="tyrannosaurus"]').click();
  panel.render('tyrannosaurus', 'all');
  panel.button.click();
  expect(get('#explore-tab-earth').getAttribute('aria-selected')).toBe('true');
  expect(list.scrollTop).toBe(58);
  toggle.click();
  toggle.click();
  expect(list.scrollTop).toBe(58);
  get('#explore-tab-people').click();
  get('[data-destination="diary"]').click();
  expect(study).toHaveBeenCalledOnce();
});

it('opens the selected action and returns focus when the catalogue is reopened', () => {
  const { panel, row, toggle, get, study, destination, layer } = mount();
  toggle.click();
  get('.catalogue-ranges button:last-child').click();
  expect(document.activeElement?.textContent).toMatch(/^S/);
  const moon = row('Moon landings');
  moon.click();
  expect(destination).toHaveBeenCalledWith(expect.objectContaining({ id: 'moon-landings' }));
  expect(panel.dialog.open).toBe(false);
  panel.button.click();
  expect(document.activeElement).toBe(moon);
  row('Mass extinctions').click();
  expect(layer).toHaveBeenCalledWith('extinctions');
  panel.button.click();
  row('Babylonian diary').click();
  expect(study).toHaveBeenCalledOnce();
  expect(panel.dialog.open).toBe(false);
});
