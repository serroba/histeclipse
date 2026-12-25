import { describe, expect, it, vi } from 'vitest';

import { maOfYear } from '../../data/iceSheets';
import { createStore } from '../../state/store';
import { defaultViewState, type ViewState } from '../../state/viewState';
import { FACING } from './holoceneGlobe';
import { createStoryGlobe, type StoryGlobeContext } from './storyGlobe';
import { PRESENT_YEAR } from '../../time/present';

function mount() {
  const store = createStore<ViewState>(defaultViewState(new Date('2026-01-01T12:00:00Z')));
  const globe = { flyTo: vi.fn(), zoomTo: vi.fn() };
  const besideGlobe = vi.fn();
  const holdAt = vi.fn((year: number) => year);
  const deepAgain = vi.fn();
  const context: StoryGlobeContext = {
    store,
    globe,
    besideGlobe,
    holdAt,
    deepAgain,
  };
  const story = createStoryGlobe(context);
  // As the page does: every view drawn is shown to it.
  store.subscribe((state) => {
    story.viewed(state);
  });
  return { store, globe, besideGlobe, holdAt, deepAgain, story };
}

describe('the Holocene chapter borrowing the globe (#475)', () => {
  it('Given the chart reaches a year, Then the globe goes there on the ice-age scale, facing the ice sheets', () => {
    const { store, globe, story, besideGlobe } = mount();
    story.follow(-20_000);
    expect(story.borrowing()).toBe(true);
    expect(story.year()).toBe(-20_000);
    expect(store.get().deepScale).toBe('ice');
    expect(store.get().ma).toBeCloseTo(maOfYear(-20_000), 3);
    expect(globe.flyTo).toHaveBeenCalledWith(FACING);
    expect(besideGlobe).toHaveBeenCalled();
  });

  it('Given the story leaves, Then the reader’s view and camera come back', () => {
    const { store, globe, story } = mount();
    const before = store.get();
    expect(story.camera()).toBeNull();
    story.follow(-20_000);
    expect(story.camera()).toEqual(before.camera);
    story.follow(null);
    expect(story.borrowing()).toBe(false);
    expect(store.get().ma).toBe(before.ma);
    expect(globe.flyTo).toHaveBeenLastCalledWith(before.camera.target);
    story.follow(null);
    expect(story.year()).toBeNull();
  });
});

describe('the year lent within the last thousand years (#1538)', () => {
  it('Given the chart moves between years that are all today to deep time, Then deep time is drawn again with each', () => {
    const { store, story, deepAgain } = mount();
    story.follow(1700);
    expect(store.get().ma).toBe(0);
    deepAgain.mockClear();
    story.follow(1849);
    story.follow(1852);
    expect(store.get().ma).toBe(0);
    expect(story.year()).toBe(1852);
    expect(deepAgain).toHaveBeenCalledTimes(2);
  });

  it('Given the moment itself changes, Then the view redraws deep time, not asked twice', () => {
    const { story, deepAgain } = mount();
    story.follow(-20_000);
    story.follow(-18_000);
    expect(deepAgain).not.toHaveBeenCalled();
  });
});

describe('one owner of the moment while the story has the globe (#845)', () => {
  it('Given the reader moves deep time’s bar, Then the chart is held there and the bar keeps the moment', () => {
    const { store, story, holdAt } = mount();
    story.follow(-20_000);
    store.set((state) => ({ ...state, ma: 2.1 }));
    expect(holdAt).toHaveBeenCalledTimes(1);
    expect(story.year()).toBeNull();
    // The chart's echo of that hold does not take the moment back.
    story.follow(holdAt.mock.results[0]?.value as number);
    expect(store.get().ma).toBe(2.1);
  });

  it('Given the reader takes the bar to Today, Then the chart is held at today, not 1950 (#1541)', () => {
    const { store, story, holdAt } = mount();
    story.follow(-3300);
    store.set((state) => ({ ...state, ma: 0 }));
    expect(holdAt).toHaveBeenCalledWith(PRESENT_YEAR);
  });

  it('Given the chart then moves of itself, Then the globe follows it again', () => {
    const { store, story } = mount();
    story.follow(-20_000);
    store.set((state) => ({ ...state, ma: 2.1 }));
    story.follow(-19_000);
    expect(store.get().ma).toBeCloseTo(maOfYear(-19_000), 3);
  });

  it('Given the story’s own moves, or no story, Then nothing is held', () => {
    const { store, story, holdAt } = mount();
    store.set((state) => ({ ...state, ma: 3 }));
    story.follow(-20_000);
    story.follow(-19_000);
    expect(holdAt).not.toHaveBeenCalled();
  });
});
