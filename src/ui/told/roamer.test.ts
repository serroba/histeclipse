import { describe, expect, it, vi } from 'vitest';

import { defaultViewState, type ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../markerCard';
import { roamer } from './roamer';
import type { Tell } from './things';

const AU = 149_597_870.7;
const home = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const card = (where: string): MarkerCardContent => ({
  title: 'Halley',
  facts: [
    ['What', 'A comet'],
    ['Where', where],
  ],
  links: [],
});

function setup() {
  let state: ViewState = { ...home, on: { kind: 'craft', id: 'd01093' } };
  const tell = vi.fn<Tell>();
  const setCamera = vi.fn();
  const refresh = vi.fn();
  const comet = roamer('comets', {
    tell,
    setCamera,
    refresh,
    change: (update) => {
      state = update(state);
    },
  });
  return { comet, tell, setCamera, refresh, view: () => state };
}

describe('a comet or an asteroid gone to', () => {
  it('Given it picked, Then the camera leaves where it was and stands beyond it', () => {
    const { comet, setCamera, refresh, view } = setup();
    comet.go('halley', [0, 2 * AU, 0], AU);
    expect(comet.told()).toBe('halley');
    expect(view()).toMatchObject({ focus: 'sun', view: 'free', on: null });
    expect(view().camera.target.longitude).toBeCloseTo(90);
    expect(setCamera).toHaveBeenCalledWith(view().camera);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('Given the moment moves on, Then it is told again only where what is known of it changes', () => {
    const { comet, tell } = setup();
    comet.keep(card('near'));
    expect(tell).not.toHaveBeenCalled();
    comet.go('halley', [AU, 0, 0], 0);
    comet.keep(card('near'));
    comet.keep(card('near'));
    expect(tell).toHaveBeenCalledOnce();
    comet.keep(card('far'));
    expect(tell).toHaveBeenCalledTimes(2);
    expect(tell.mock.lastCall?.[1]?.key).toBe('comets halley');
  });

  it('Given it is no longer drawn, or put away, Then it is told of no more', () => {
    const { comet, tell, refresh } = setup();
    comet.keep(null);
    expect(tell).not.toHaveBeenCalled();
    comet.go('halley', [AU, 0, 0], 0);
    comet.keep(card('near'));
    tell.mock.lastCall?.[1]?.away?.();
    expect(comet.told()).toBeNull();
    expect(refresh).toHaveBeenCalledTimes(2);
    comet.go('halley', [AU, 0, 0], 0);
    comet.keep(card('near'));
    comet.keep(null);
    expect(tell).toHaveBeenLastCalledWith('comets', null);
    expect(comet.told()).toBeNull();
  });
});
