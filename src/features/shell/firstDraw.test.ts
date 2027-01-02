import { describe, expect, it, vi } from 'vitest';

import { onChange } from '../../state/redraws';
import { defaultViewState, type ViewState } from '../../state/viewState';
import { firstDraw } from './firstDraw';

const OPENED = defaultViewState(new Date(Date.UTC(2027, 0, 2)));
const PICKED: ViewState = {
  ...OPENED,
  galactic: 'v616-mon',
  camera: { ...OPENED.camera, distance: 3.7e7 },
};

function drawing(state: ViewState) {
  const seen: [string | null, string | null | undefined][] = [];
  const centred = vi.fn();
  const setCamera = vi.fn();
  firstDraw(
    [
      { draw: (now, was) => seen.push([now.galactic, was === null ? undefined : was.galactic]) },
      { when: onChange((now) => [now.galactic]), draw: centred },
    ],
    { get: () => state },
    OPENED,
    { setCamera },
  );
  return { seen, centred, setCamera };
}

describe('the first draw', () => {
  it('Given nothing picked meanwhile, Then the view the page opened with is drawn once', () => {
    const { seen, centred, setCamera } = drawing(OPENED);
    expect(seen).toEqual([[null, undefined]]);
    expect(centred).not.toHaveBeenCalled();
    expect(setCamera).not.toHaveBeenCalled();
  });

  it('Given a place picked while the page loaded, Then it is drawn as a change, and gone to', () => {
    const { seen, centred, setCamera } = drawing(PICKED);
    expect(seen).toEqual([
      [null, undefined],
      ['v616-mon', null],
    ]);
    expect(centred).toHaveBeenCalledOnce();
    expect(setCamera).toHaveBeenCalledWith(PICKED.camera);
  });

  it('Given a change that keeps the camera, Then the globe is left alone', () => {
    const { setCamera } = drawing({ ...OPENED, location: null, why: null });
    expect(setCamera).not.toHaveBeenCalled();
  });
});
