// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { IDENTITY, type Matrix3 } from '../../astro/matrix';
import { defaultViewState, type ViewState } from '../../state/viewState';
import { waysOut } from './galaxyWays';
import { lightFollower } from './light/follow';
import type { SpaceContext } from './outerLayer';

function setup(turned: Matrix3 | null = IDENTITY) {
  let state: ViewState = {
    ...defaultViewState(new Date('2026-12-20T00:00:00Z')),
    ma: 70,
    cosmos: '3c-273',
    ageGyr: 12,
    galaxies: 'observed',
    cosmicScale: 'comoving',
  };
  const change = vi.fn((update: (state: ViewState) => ViewState) => {
    state = update(state);
  });
  const setCamera = vi.fn();
  const context = { change, camera: { setCamera } } as unknown as SpaceContext;
  return {
    out: waysOut(context, () => turned),
    follow: lightFollower(context, () => turned),
    change,
    setCamera,
    state: () => state,
  };
}

it('flies out to follow the light of the farthest galaxy, half way here, as one step', () => {
  const { out, state, change, setCamera } = setup();
  out.light();
  expect(state()).toMatchObject({
    ma: null,
    cosmos: 'mom-z14',
    ageGyr: 7,
    galaxies: 'observed',
    cosmicScale: 'physical',
  });
  expect(change).toHaveBeenCalledExactlyOnceWith(expect.any(Function), 'step');
  expect(setCamera).toHaveBeenCalledExactlyOnceWith(state().camera);
});

it('waits for a light that left later', () => {
  const { follow, state } = setup();
  follow({ id: '3c-273', ageGyr: 11.744 });
  expect(state()).toMatchObject({ cosmos: '3c-273', ageGyr: 11.744 });
});

it('leaves a light followed for the survey or the farthest galaxy, lit as they formed', () => {
  const { out, state } = setup();
  out.web();
  const plain = { ageGyr: null, cosmicScale: 'physical', galaxies: 'formed', ma: null };
  expect(state()).toMatchObject({ cosmos: 'desi', ...plain });
  out.light();
  out.distant();
  expect(state()).toMatchObject({ cosmos: 'webb-mom-z14', ...plain });
});

it('stays put until the sky is known', () => {
  const { out, change } = setup(null);
  out.light();
  out.distant();
  expect(change).not.toHaveBeenCalled();
});
