import type { Vector2 } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { createCurtain } from './curtain';

/** A view 400 by 300 px, with what is asked of its renderer, its map and its drawing written down. */
function view(twoSided: boolean) {
  const calls: string[] = [];
  const renderer = {
    getSize: (target: Vector2) => target.set(400, 300),
    setScissor: (...box: number[]) => calls.push(`scissor ${box.join(' ')}`),
    setScissorTest: (on: boolean) => calls.push(`test ${String(on)}`),
  };
  const map = { twoSided, side: (other: boolean) => calls.push(`side ${String(other)}`) };
  let draw: ((render: () => void) => void) | null = null;
  const invalidate = vi.fn();
  const stage = {
    drawWith(next: (render: () => void) => void) {
      draw = next;
    },
    invalidate,
  };
  const at = createCurtain(renderer, map, stage);
  const frame = (): string[] => {
    calls.length = 0;
    draw?.(() => calls.push('render'));
    return [...calls];
  };
  return { at, frame, invalidate };
}

describe('the curtain down the globe (#2405)', () => {
  it('Given no line, Then the frame is drawn once, as ever', () => {
    const { frame } = view(true);
    expect(frame()).toEqual(['render']);
  });

  it('Given a line and a map with one side, Then the frame is still drawn once', () => {
    const { at, frame } = view(false);
    at(200);
    expect(frame()).toEqual(['render']);
  });

  it('Given a line, Then each side is drawn in its part, the other side’s map right of it', () => {
    const { at, frame } = view(true);
    at(150.4);
    expect(frame()).toEqual([
      'test true',
      'scissor 0 0 150 300',
      'render',
      'side true',
      'scissor 150 0 251 300',
      'render',
      'side false',
      'test false',
    ]);
  });

  it('Given the line at an edge, Then only the side left in view is drawn', () => {
    const { at, frame } = view(true);
    at(-20);
    expect(frame()).toEqual([
      'test true',
      'side true',
      'scissor 0 0 401 300',
      'render',
      'side false',
      'test false',
    ]);
    at(900);
    expect(frame()).toEqual(['test true', 'scissor 0 0 400 300', 'render', 'test false']);
  });

  it('Given the line moved, Then a frame is asked for; not when it stays', () => {
    const { at, invalidate } = view(true);
    at(100);
    at(100);
    expect(invalidate).toHaveBeenCalledTimes(1);
    at(null);
    expect(invalidate).toHaveBeenCalledTimes(2);
  });
});
