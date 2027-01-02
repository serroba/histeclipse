// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { createStore } from '../state/store';
import { defaultViewState } from '../state/viewState';
import { lateTimeline } from './part';
import type { LaunchesContext } from './spacecraft';
import { mountTimeBars } from './timeBars';

const launches = {
  root: document.createElement('div'),
  extras: document.createElement('span'),
  show: vi.fn(),
  render: vi.fn(),
  earthFace: vi.fn((jd: number) => jd + 1),
  spacecraftStory: vi.fn(),
};
const ozone = {
  root: document.createElement('div'),
  extras: document.createElement('span'),
  show: vi.fn(),
  render: vi.fn(),
};
vi.mock('./spacecraft', () => ({ mountLaunches: () => launches }));
vi.mock('./ozone', () => ({ mountOzoneBar: () => ozone }));

describe('the bars that run the time in place of the years’ own (#805)', () => {
  it('Given the page, Then the launches’ bar and ozone’s are mounted as one part: both shown and drawn, each where the one part lies, the launches turning Earth’s face', () => {
    const track = document.createElement('div');
    track.setAttribute('data-lent', '');
    const state = defaultViewState(new Date('2026-01-01T00:00:00Z'));
    const bars = mountTimeBars({
      history: { root: track, extras: document.createElement('span'), stop: vi.fn() },
      store: createStore(state),
      why: () => document.createElement('button'),
    } as unknown as LaunchesContext);
    expect([...bars.root.children]).toEqual([launches.root, ozone.root]);
    const [first, second, curves] = bars.extras.children;
    expect([first, second]).toEqual([launches.extras, ozone.extras]);
    // Not boxes themselves: their children lie where they do.
    expect(bars.root.style.display).toBe('contents');
    expect(bars.extras.style.display).toBe('contents');
    bars.show(state);
    // The slider is the years' again until a bar takes it, and the curves' switch is there.
    expect(track.hasAttribute('data-lent')).toBe(false);
    expect((curves as HTMLElement).hidden).toBe(false);
    bars.render(state);
    expect(launches.show).toHaveBeenCalledWith(state);
    expect(ozone.show).toHaveBeenCalledWith(state);
    expect(launches.render).toHaveBeenCalledWith(state);
    expect(ozone.render).toHaveBeenCalledWith(state);
    expect(bars.earthFace(10)).toBe(11);
    const late = lateTimeline(540);
    const changed = vi.fn();
    const days = [2451545, 2451546];
    expect(late.timeline.spacecraftStory?.(days, changed)).toBeUndefined();
    late.bind({
      years: { travelling: () => false },
      deepTime: { playing: () => false, paused: () => false, oldest: () => 540 },
      launches: bars,
    });
    late.timeline.spacecraftStory?.(days, changed);
    expect(launches.spacecraftStory).toHaveBeenCalledExactlyOnceWith(days, changed);
  });
});
