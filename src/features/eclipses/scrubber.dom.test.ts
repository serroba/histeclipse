// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createScrubber, SCRUB_RANGE_MINUTES } from './scrubber';

/** Frames run by hand: each `frame(at)` runs the one waiting at `at` ms. */
let waiting: FrameRequestCallback | null = null;
function frame(at: number): void {
  const next = waiting;
  waiting = null;
  next?.(at);
}

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    waiting = callback;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    waiting = null;
  });
  vi.spyOn(performance, 'now').mockReturnValue(0);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

function opened(offsetMinutes = 95) {
  const onScrub = vi.fn();
  const scrubber = createScrubber(onScrub);
  document.body.append(scrubber.root);
  const view = (minutes: number) => ({ offsetMinutes: minutes, timeLabel: '16:01 UT', key: 'a' });
  scrubber.render(view(offsetMinutes));
  const play = scrubber.root.querySelector<HTMLButtonElement>('.scrubber-play');
  const slider = scrubber.root.querySelector<HTMLInputElement>('.scrubber-range');
  if (play === null || slider === null) throw new Error('no transport');
  return { scrubber, onScrub, play, slider, view };
}

describe('the eclipse’s time (#986, #1613)', () => {
  it('shows the moment and where it is from greatest', () => {
    const { scrubber, slider } = opened();
    expect(scrubber.root.hidden).toBe(false);
    expect(slider.value).toBe('95');
    expect(scrubber.root.querySelector('.scrubber-time')?.textContent).toContain('16:01 UT');
  });

  it('newly opened past its start, ▶ is named for going back to the start, and does', () => {
    const { play, onScrub } = opened();
    expect(play.getAttribute('aria-label')).toBe('Play from the eclipse’s start');
    expect(play.title).toBe('Play from the eclipse’s start');
    play.click();
    expect(onScrub).toHaveBeenCalledWith(-SCRUB_RANGE_MINUTES);
    expect(play.getAttribute('aria-label')).toBe('Pause');
  });

  it('paused after playing, ▶ is plain Play and goes on from where it is', () => {
    const { play, onScrub, scrubber, view } = opened();
    play.click();
    scrubber.render(view(-170));
    play.click();
    expect(play.getAttribute('aria-label')).toBe('Play');
    onScrub.mockClear();
    play.click();
    expect(onScrub).not.toHaveBeenCalled();
  });

  it('dragged by the reader, it pauses and ▶ goes on from there', () => {
    const { play, slider, onScrub } = opened();
    slider.value = '40';
    slider.dispatchEvent(new Event('input'));
    expect(onScrub).toHaveBeenCalledWith(40);
    expect(play.getAttribute('aria-label')).toBe('Play');
  });

  it('plays on at the minutes a second picked, and stops at the end', () => {
    const { play, onScrub, scrubber, view } = opened();
    play.click();
    scrubber.render(view(0));
    frame(500);
    // 12 minutes a second, half a second: six minutes on.
    expect(onScrub).toHaveBeenLastCalledWith(6);
    scrubber.render(view(SCRUB_RANGE_MINUTES));
    frame(1500);
    expect(play.getAttribute('aria-label')).toBe('Play from the eclipse’s start');
  });

  it('waits a frame that is too soon for a minute to pass', () => {
    const { play, onScrub, scrubber, view } = opened();
    play.click();
    scrubber.render(view(0));
    onScrub.mockClear();
    frame(10);
    expect(onScrub).not.toHaveBeenCalled();
    expect(waiting).not.toBeNull();
  });

  it('a frame already asked for does nothing once paused', () => {
    const { play, onScrub, scrubber, view } = opened();
    play.click();
    scrubber.render(view(0));
    const late = waiting;
    play.click();
    onScrub.mockClear();
    late?.(5000);
    expect(onScrub).not.toHaveBeenCalled();
  });

  it('with no eclipse, it hides and stops', () => {
    const { play, scrubber } = opened();
    play.click();
    scrubber.render(null);
    expect(scrubber.root.hidden).toBe(true);
    expect(waiting).toBeNull();
  });
});
