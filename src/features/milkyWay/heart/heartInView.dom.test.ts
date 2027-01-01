// @vitest-environment happy-dom
import { beforeEach, expect, it, vi } from 'vitest';
import { TODAY } from '../../../astro/expansion';
import type { Projection } from '../../../globe/galaxyProjection';
import type { LayerHost } from '../../../globe/layerHost';
import type { SpaceContext } from '../outerLayer';
import { pictureInView } from '../pictureInView';
import { heartInView } from './heartInView';
import { heartView } from './heartView';

vi.mock('../pictureInView', () => ({ pictureInView: vi.fn() }));
vi.mock('./heartView', () => ({ heartView: vi.fn() }));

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
const view = {} as Projection;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(pictureInView).mockReturnValue(picture);
  vi.mocked(heartView).mockReturnValue(heart);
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

it('puts both away when the view is left, and lets go of both', () => {
  const { shown } = setup();
  shown.releaseStellar();
  expect([picture.releaseStellar, heart.leave].map((f) => f.mock.calls.length)).toEqual([1, 1]);
  shown.dispose();
  expect([picture.dispose, heart.dispose].map((f) => f.mock.calls.length)).toEqual([1, 1]);
});
