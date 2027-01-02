// @vitest-environment happy-dom
import { beforeEach, expect, it, vi } from 'vitest';
import { TODAY } from '../../../astro/expansion';
import type { Projection } from '../../../globe/galaxyProjection';
import type { LayerHost } from '../../../globe/layerHost';
import type { SpaceContext } from '../outerLayer';
import { pictureInView } from '../pictureInView';
import { giantView } from '../giants/giantView';
import { heartInView } from './heartInView';
import { heartView } from './heartView';

vi.mock('../pictureInView', () => ({ pictureInView: vi.fn() }));
vi.mock('./heartView', () => ({ heartView: vi.fn() }));
vi.mock('../giants/giantView', () => ({ giantView: vi.fn() }));

const picture = {
  draw: vi.fn(() => 0),
  releaseStellar: vi.fn(),
  discFrame: vi.fn(),
  setIntruder: vi.fn(),
  dispose: vi.fn(),
};
const heart = {
  story: document.createElement('section'),
  entrance: document.createElement('div'),
  draw: vi.fn(() => 0),
  paint: vi.fn(),
  leave: vi.fn(),
  dispose: vi.fn(),
};
const giants = {
  entrance: vi.fn<(id: string) => HTMLElement | null>(() => null),
  draw: vi.fn(() => 0),
  leave: vi.fn(),
  dispose: vi.fn(),
};
const view = {} as Projection;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(pictureInView).mockReturnValue(picture);
  vi.mocked(heartView).mockReturnValue(heart);
  vi.mocked(giantView).mockReturnValue(giants);
});

function setup() {
  const notes = document.createElement('div');
  notes.append(document.createElement('p'));
  const invalidate = vi.fn();
  const shown = heartInView({} as LayerHost, {} as SpaceContext, notes, invalidate);
  return { notes, invalidate, shown };
}

it('tells its story first in the corner, and leads in from M87’s card alone', () => {
  const { notes, shown } = setup();
  expect(notes.firstElementChild).toBe(heart.story);
  expect(shown.entrance('m87')).toBe(heart.entrance);
  expect(shown.entrance('m51')).toBeNull();
});

it('draws M87’s nested pictures in its own one’s place, in today’s universe', () => {
  const { shown, invalidate } = setup();
  picture.draw.mockReturnValue(0.2);
  heart.draw.mockReturnValue(0.9);
  expect(shown.draw(view, 'galaxy-m87', TODAY)).toBe(0.9);
  expect(picture.draw).toHaveBeenLastCalledWith(view, null, TODAY);
  expect(heart.draw).toHaveBeenLastCalledWith(view, true);
  expect(invalidate).toHaveBeenCalledOnce();
  // As much of it shown as before: the names stay as they were laid out.
  shown.draw(view, 'galaxy-m87', TODAY);
  expect(invalidate).toHaveBeenCalledOnce();
  heart.draw.mockReturnValue(0);
  for (const [key, age] of [
    ['galaxy-m51', TODAY],
    ['galaxy-m87', 1],
  ] as const) {
    expect(shown.draw(view, key, age)).toBe(0.2);
    expect(picture.draw).toHaveBeenLastCalledWith(view, key, age);
    expect(heart.draw).toHaveBeenLastCalledWith(view, false);
  }
});

it('draws a giant over its own flat picture, and leads in to it from its card', () => {
  const { shown } = setup();
  picture.draw.mockReturnValue(1);
  heart.draw.mockReturnValue(0);
  giants.draw.mockReturnValue(0.4);
  expect(shown.draw(view, 'famous-ton-618', TODAY)).toBe(1);
  expect(picture.draw).toHaveBeenLastCalledWith(view, 'famous-ton-618', TODAY);
  expect(giants.draw).toHaveBeenLastCalledWith(view, 'famous-ton-618');
  // With the universe's clock turned back, it is not there to go in to.
  shown.draw(view, 'famous-ton-618', 1);
  expect(giants.draw).toHaveBeenLastCalledWith(view, null);
  const way = document.createElement('div');
  giants.entrance.mockReturnValueOnce(way);
  expect(shown.entrance('ton-618')).toBe(way);
  expect(giants.entrance).toHaveBeenLastCalledWith('ton-618');
});

it('puts each away when the view is left, and lets go of each', () => {
  const { shown } = setup();
  shown.releaseStellar();
  const calls = (of: readonly { mock: { calls: unknown[] } }[]) =>
    of.map((f) => f.mock.calls.length);
  expect(calls([picture.releaseStellar, heart.leave, giants.leave])).toEqual([1, 1, 1]);
  shown.dispose();
  expect(calls([picture.dispose, heart.dispose, giants.dispose])).toEqual([1, 1, 1]);
});
