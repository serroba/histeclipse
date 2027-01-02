import { describe, expect, it } from 'vitest';

import { followHistory } from './history';
import { serializeViewState } from '../../state/url';
import { createStore } from '../../state/store';
import { defaultViewState } from '../../state/viewState';
import type { GlobeCamera, ViewState } from '../../state/viewState';

function setUp(opened: ViewState) {
  const store = createStore(opened);
  const listeners: (() => void)[] = [];
  const leaving: (() => void)[] = [];
  const keeping: (() => void)[] = [];
  const kept: ViewState[] = [];
  let flushed = 0;
  const location = { search: '' };
  const adopted: ViewState[] = [];
  const glided: GlobeCamera[] = [];
  followHistory({
    window: {
      location,
      addEventListener: (type: string, listener: () => void) => {
        if (type === 'popstate') listeners.push(listener);
        if (type === 'pagehide') leaving.push(listener);
        if (type === 'view-kept') keeping.push(listener);
      },
    } as never,
    store,
    sync: {
      adopt: (state) => adopted.push(state),
      keep: (state) => kept.push(state),
      flush: () => {
        flushed += 1;
      },
    },
    globe: { setCamera: (camera) => glided.push(camera) },
  });
  const back = (state: ViewState) => {
    location.search = `?${serializeViewState(state)}`;
    for (const listener of listeners) listener();
  };
  const leave = () => {
    for (const listener of leaving) listener();
    return flushed;
  };
  const keep = () => {
    for (const listener of keeping) listener();
    return kept;
  };
  return { store, adopted, glided, back, leave, keep };
}

describe('Back and Forward', () => {
  const opened = defaultViewState(new Date('2024-04-08T18:17Z'));
  const earlier: ViewState = {
    ...opened,
    camera: { target: { latitude: 30, longitude: -100 }, distance: 2 },
  };

  it('Given an earlier view of the same body, Then it is shown, taken as written, and the camera glides there', () => {
    const { store, adopted, glided, back } = setUp(opened);
    back(earlier);
    expect(store.get().camera.distance).toBeCloseTo(2);
    expect(adopted).toHaveLength(1);
    expect(glided).toHaveLength(1);
    expect(glided[0]?.distance).toBeCloseTo(2);
    expect(glided[0]?.target.latitude).toBeCloseTo(30);
  });

  it('Given an earlier view of another body, Then the focus changes first, then the camera says where it lands', () => {
    const order: string[] = [];
    const { store, glided, back } = setUp(opened);
    store.subscribe((state) => order.push(`focus ${state.focus}`));
    back({ ...earlier, focus: 'moon' });
    order.push(`camera ${String(glided.at(-1)?.distance)}`);
    expect(store.get().focus).toBe('moon');
    expect(order).toEqual(['focus moon', 'camera 2']);
  });

  it('Given only what was open over the view gone, Then the view is written, and nothing moves', () => {
    const { store, keep, glided, adopted } = setUp(opened);
    store.set(() => earlier);
    expect(keep()).toEqual([earlier]);
    expect(store.get()).toBe(earlier);
    expect([...glided, ...adopted]).toEqual([]);
  });

  it('Given the page going away, Then the view it was left at is written', () => {
    const { leave } = setUp(opened);
    expect(leave()).toBe(1);
  });
});
