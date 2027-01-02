// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { defaultViewState } from '../../state/viewState';
import { mountExplore } from '.';

describe('Explore on the page', () => {
  it('Given a destination picked, Then its view opens, every other story ended; Search opens Search; the view marks the one arrived at', () => {
    const query = vi.fn<(change: (current: string) => string) => void>();
    const open = vi.fn();
    const part = mountExplore({
      insideEarth: vi.fn(),
      pick: vi.fn(),
      exoplanets: vi.fn(),
      investigation: vi.fn(),
      opener: { anchor: vi.fn(), query },
      search: { open },
      famous: document.createElement('button'),
      animals: { button: document.createElement('button'), storyLayers: ['feathers'] },
    });
    document.body.append(part.button, part.dialog);
    part.button.click();
    document.querySelector<HTMLButtonElement>('[data-destination="moon-landings"]')?.click();
    const change = query.mock.calls[0]?.[0] ?? ((current: string) => current);
    // An animal's story and the feathers' end; a layer the reader chose stays (#1612).
    const opened = new URLSearchParams(change('life=mammals:1:2&layers=feathers,empires&ma=150'));
    expect(opened.get('explore')).toBe('moon-landings');
    expect(opened.has('life')).toBe(false);
    expect(opened.get('layers')).toBe('empires,spacecraft');
    part.show({ ...defaultViewState(new Date()), explore: 'moon-landings' });
    expect(
      document.querySelector('[data-destination="moon-landings"]')?.getAttribute('aria-current'),
    ).toBe('true');
    document.querySelector<HTMLButtonElement>('.explore-search')?.click();
    expect(open).toHaveBeenCalledOnce();
  });

  it('Given a reader who arrived at Human origins and then went to today, When they fit the topic, Then only its time comes back, the bar over it', () => {
    const query = vi.fn<(change: (current: string) => string) => void>();
    const part = mountExplore({
      insideEarth: vi.fn(),
      pick: vi.fn(),
      exoplanets: vi.fn(),
      investigation: vi.fn(),
      opener: { anchor: vi.fn(), query },
      search: { open: vi.fn() },
      famous: document.createElement('button'),
      animals: { button: document.createElement('button'), storyLayers: ['feathers'] },
    });
    document.body.replaceChildren(part.context);
    part.show({ ...defaultViewState(new Date()), explore: 'human-origins' });
    const fit = part.context.querySelector<HTMLButtonElement>('.explore-fit');
    expect(fit?.hidden).toBe(false);
    fit?.click();
    const change = query.mock.calls[0]?.[0] ?? ((current: string) => current);
    expect(change('t=2026-01-01T12:00Z&cal=gregorian&cam=1,2,3&layers=empires')).toBe(
      // And the bar over its finds' time (#1078).
      'cam=1,2,3&layers=empires&ma=0.315&scale=ice&dw=0.348,0.012',
    );
  });

  it('Given a reader who left the eclipse of Thales for deep time, When they fit the topic, Then its eclipse and its shadow come back, and the animal told meanwhile ends (#1612)', () => {
    const query = vi.fn<(change: (current: string) => string) => void>();
    const part = mountExplore({
      insideEarth: vi.fn(),
      pick: vi.fn(),
      exoplanets: vi.fn(),
      investigation: vi.fn(),
      opener: { anchor: vi.fn(), query },
      search: { open: vi.fn() },
      famous: document.createElement('button'),
      animals: { button: document.createElement('button'), storyLayers: ['feathers'] },
    });
    document.body.replaceChildren(part.context);
    part.show({ ...defaultViewState(new Date()), explore: 'eclipse-of-thales', ma: 150 });
    part.context.querySelector<HTMLButtonElement>('.explore-fit')?.click();
    const change = query.mock.calls[0]?.[0] ?? ((current: string) => current);
    const fitted = new URLSearchParams(
      change('ma=150&scale=all&layers=temperature,feathers&life=mammals:1:2&cam=1,2,3'),
    );
    expect(fitted.get('sel')).toBe('solar:-0584-05-28');
    expect(fitted.get('t')).toBe('-0584-05-28T16:01Z');
    expect(fitted.get('layers')).toBe('temperature,eclipses');
    expect(fitted.has('life')).toBe(false);
    expect(fitted.has('ma')).toBe(false);
    expect(fitted.get('cam')).toBe('1,2,3');
  });

  it('Given Space, Then Famous eclipses is listed, and picking it opens their list and closes Explore', () => {
    const famous = document.createElement('button');
    const listed = vi.fn();
    famous.addEventListener('click', listed);
    const part = mountExplore({
      insideEarth: vi.fn(),
      pick: vi.fn(),
      exoplanets: vi.fn(),
      investigation: vi.fn(),
      opener: { anchor: vi.fn(), query: vi.fn() },
      search: { open: vi.fn() },
      famous,
      animals: { button: document.createElement('button'), storyLayers: ['feathers'] },
    });
    document.body.replaceChildren(part.button, ...part.dialogs);
    part.button.click();
    document.querySelector<HTMLButtonElement>('[data-destination="famous-eclipses"]')?.click();
    expect(listed).toHaveBeenCalledOnce();
    expect(part.dialog.open).toBe(false);
  });

  it('Given All subjects, Then picking one asks to turn its layer on and go where it draws (#750)', () => {
    const query = vi.fn<(change: (current: string) => string) => void>();
    const part = mountExplore({
      insideEarth: vi.fn(),
      pick: vi.fn(),
      exoplanets: vi.fn(),
      investigation: vi.fn(),
      opener: { anchor: vi.fn(), query },
      search: { open: vi.fn() },
      famous: document.createElement('button'),
      animals: { button: document.createElement('button'), storyLayers: ['feathers'] },
    });
    document.body.replaceChildren(part.button, ...part.dialogs);
    part.button.click();
    document.querySelector<HTMLButtonElement>('#explore-tab-climate')?.click();
    document.querySelector<HTMLButtonElement>('[data-layer="ozone"]')?.click();
    const change = query.mock.calls[0]?.[0] ?? ((current: string) => current);
    expect(change('t=2006-10-01T12:00Z')).toContain('layers=ozone');
    part.dialog.querySelector<HTMLButtonElement>('[data-destination="climate-futures"]')?.click();
    const projection = query.mock.calls[1]?.[0];
    expect(projection?.('life=mammals:1:2&layers=feathers,ozone&ma=3&cam=-24,134,4')).toBe(
      'layers=futures&cam=-24,134,4',
    );
    expect(part.dialog.open).toBe(false);
  });

  it('Given Life, Then An animal’s story is listed, and picking it opens the animals’ finder', () => {
    const animals = document.createElement('button');
    const found = vi.fn();
    animals.addEventListener('click', found);
    const part = mountExplore({
      insideEarth: vi.fn(),
      pick: vi.fn(),
      exoplanets: vi.fn(),
      investigation: vi.fn(),
      opener: { anchor: vi.fn(), query: vi.fn() },
      search: { open: vi.fn() },
      famous: document.createElement('button'),
      animals: { button: animals, storyLayers: [] },
    });
    document.body.replaceChildren(part.button, ...part.dialogs);
    part.button.click();
    document.querySelector<HTMLButtonElement>('#explore-tab-life')?.click();
    expect(document.querySelector('[data-destination="tree-of-life"]')).toBeNull();
    document.querySelector<HTMLButtonElement>('[data-destination="animal-story"]')?.click();
    expect(found).toHaveBeenCalledOnce();
  });
});

it('offers the same guided first landing from Explore, Search and the Moon landings line', () => {
  const before = location.href;
  const part = mountExplore({
    insideEarth: vi.fn(),
    pick: vi.fn(),
    exoplanets: vi.fn(),
    investigation: vi.fn(),
    opener: {
      anchor: vi.fn(),
      query(change) {
        history.replaceState(
          {},
          '',
          '?' + change('ma=150&layers=feathers,empires&life=mammals:1:2'),
        );
      },
    },
    search: { open: vi.fn() },
    famous: document.createElement('button'),
    animals: { button: document.createElement('button'), storyLayers: ['feathers'] },
  });
  const state = defaultViewState(new Date());
  document.body.replaceChildren(part.button, part.dialog, part.context);
  part.button.click();
  const question = 'How do we know people walked on the Moon?';
  expect(part.dialog.textContent).toContain(question);
  const [result] = part.discover('moon landing evidence');
  expect(result?.label).toBe('Moon landing evidence');
  result?.open();
  const target = location.search;
  const params = new URLSearchParams(target);
  expect(params.get('focus')).toBe('moon');
  expect(params.get('explore')).toBe('moon-evidence');
  expect(params.get('layers')).toBe('empires,spacecraft');
  expect(params.get('mission')).toBe('d00273');
  expect(params.has('life')).toBe(false);
  expect(history.state).toMatchObject({ moonTourReturn: true });
  history.replaceState(null, '', before);
  part.show({ ...state, explore: 'moon-landings' });
  const button = part.context.querySelector<HTMLButtonElement>('.moon-tour-start');
  expect(button?.hidden).toBe(false);
  button?.click();
  expect(location.search).toBe(target);
  part.show({ ...state, explore: 'moon-evidence' });
  expect(button?.hidden).toBe(true);
  history.replaceState(null, '', before);
});
