import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { framePacer } from './frames';

let asked: number[] = [];
let cancelled: number[] = [];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  asked = [];
  cancelled = [];
  vi.stubGlobal('requestAnimationFrame', () => asked.push(asked.length + 1));
  vi.stubGlobal('cancelAnimationFrame', (id: number) => cancelled.push(id));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** A pacer just past a slow frame (300 ms), so its next ask waits rather than asks at once. */
function afterSlowFrame() {
  const frames = framePacer();
  frames.gap(0);
  frames.gap(300);
  return frames;
}

describe('framePacer', () => {
  it('asks at once after a quick frame, and waits as long as a slow one took', () => {
    const frames = framePacer();
    frames.gap(0);
    frames.gap(16);
    frames.ask(() => undefined);
    expect(asked).toHaveLength(1);

    const slow = afterSlowFrame();
    slow.ask(() => undefined);
    expect(asked).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(1);
    vi.advanceTimersByTime(300);
    expect(asked).toHaveLength(2);
  });

  // A wait left running asked for a frame after its page had gone (#1762).
  it('leaves no wait running once stopped', () => {
    const frames = afterSlowFrame();
    frames.ask(() => undefined);
    expect(vi.getTimerCount()).toBe(1);
    frames.stop();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(1000);
    expect(asked).toHaveLength(0);
  });

  it('calls off a frame asked and not yet come, once stopped', () => {
    const frames = framePacer();
    frames.ask(() => undefined);
    frames.stop();
    expect(cancelled).toEqual([1]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('leaves no wait running once the request it handed out is cancelled', () => {
    const frames = afterSlowFrame();
    const cancel = frames.ask(() => undefined);
    cancel();
    expect(vi.getTimerCount()).toBe(0);
    // Stopping after is harmless: nothing is left to call off.
    frames.stop();
    expect(cancelled).toEqual([]);
  });

  it('keeps one request out: asking again calls off the wait before it', () => {
    const frames = afterSlowFrame();
    frames.ask(() => undefined);
    // Asked again with no frame between (the wait already counted), it asks at once.
    frames.ask(() => undefined);
    expect(vi.getTimerCount()).toBe(0);
    expect(asked).toHaveLength(1);
    frames.stop();
    expect(cancelled).toEqual([1]);
  });

  it('asks for the next frame from inside a frame without calling it off', () => {
    const frames = framePacer();
    const ticks: number[] = [];
    let run: FrameRequestCallback = () => undefined;
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      run = callback;
      return asked.push(asked.length + 1);
    });
    const tick = (now: number): void => {
      ticks.push(now);
      frames.gap(now);
      if (ticks.length < 2) frames.ask(tick);
    };
    frames.ask(tick);
    run(10);
    run(26);
    expect(ticks).toEqual([10, 26]);
    expect(cancelled).toEqual([]);
  });
});
