import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { adaptiveScale } from './adaptiveScale';

describe('how big something costly is drawn', () => {
  let now = 0;
  let frame: (() => void) | null = null;

  beforeEach(() => {
    now = 0;
    frame = null;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.stubGlobal('requestAnimationFrame', (next: () => void) => {
      frame = next;
      return 1;
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  /** Draw `times` frames, the next coming `cost` ms after each. */
  function draw(scale: { time(): void }, cost: number, times = 1): void {
    for (let k = 0; k < times; k += 1) {
      scale.time();
      now += cost;
      frame?.();
    }
  }

  it('stays whole while frames come quickly, and through one slow one', () => {
    const scale = adaptiveScale();
    draw(scale, 16, 10);
    draw(scale, 60);
    draw(scale, 16);
    expect(scale.step()).toBe(1);
  });

  it('shrinks after two slow frames, or one very slow, but never below a quarter', () => {
    const twice = adaptiveScale();
    draw(twice, 60, 2);
    expect(twice.step()).toBeLessThan(1);
    const spike = adaptiveScale();
    draw(spike, 400);
    expect(spike.step()).toBe(0.5);
    draw(spike, 400, 9);
    expect(spike.step()).toBe(0.25);
  });

  it('grows back once frames run quickly again', () => {
    const scale = adaptiveScale(0.25);
    draw(scale, 16, 5);
    expect(scale.step()).toBe(0.25);
    draw(scale, 16, 60);
    expect(scale.step()).toBe(1);
  });

  it('tells where it ended, for the next to start from, and times one frame at a time', () => {
    const learn = vi.fn();
    const scale = adaptiveScale(1, learn);
    scale.time();
    now = 10;
    scale.time();
    now = 400;
    frame?.();
    expect(learn).toHaveBeenCalledTimes(1);
    expect(learn).toHaveBeenLastCalledWith(0.5);
  });
});
