import { describe, expect, it, vi } from 'vitest';

import type { LayerLoad } from '../../state/activeLayers';
import type { ViewState } from '../../state/viewState';
import { heldBack } from './heldBack';

const CAMERA = { target: { latitude: 27, longitude: -167 }, distance: 3.7e12 };

/** As much of the view as is read here. */
type Asked = Pick<ViewState, 'galactic' | 'hole' | 'camera'> & { readonly kept?: string };

/** A view asking for `galactic` and `hole`, and a file that stands as `status` says. */
function setUp(galactic: string | null, hole: string | null = null) {
  let state: Asked = {
    galactic: null,
    hole: null,
    camera: CAMERA,
    kept: 'the rest of the view',
  };
  let status: 'idle' | 'loading' | 'failed' | 'loaded' = 'loading';
  const retry = vi.fn();
  const change = vi.fn((update: (from: ViewState) => ViewState) => {
    go(update(state as ViewState));
  });
  const place = vi.fn();
  const held = heldBack(
    { change, camera: { setCamera: place } },
    {
      status: () => status,
      report: (): LayerLoad | null => (status === 'failed' ? { state: 'failed', retry } : null),
    },
  );
  /** The view changes, and the Galaxy and the close-up are shown it, as the feature does. */
  function go(next: Partial<Asked>): void {
    state = { ...state, ...next };
    held.picked(state.galactic);
    held.closeUp(state.hole);
  }
  go({ galactic, hole });
  return {
    held,
    retry,
    change,
    place,
    go,
    state: () => state,
    ends(how: typeof status) {
      status = how;
      held.settled();
    },
  };
}

describe('a black hole asked for when its file does not come (#2309)', () => {
  it('Given a link to one only the file places, When the file fails, Then it and its close-up are let go of, so Earth is not shown as the black hole', () => {
    const view = setUp('v404-cygni', 'v404-cygni');
    view.ends('failed');
    expect(view.state()).toEqual({
      galactic: null,
      hole: null,
      camera: CAMERA,
      kept: 'the rest of the view',
    });
    // And the camera goes where the link says, about Earth: not left at its wait by Earth.
    expect(view.place).toHaveBeenCalledExactlyOnceWith(CAMERA, 'instant');
  });

  it('Given it was let go of, When the file comes on Try again, Then the reader is taken to it, close up as asked', () => {
    const view = setUp('v404-cygni', 'v404-cygni');
    view.ends('failed');
    view.ends('loaded');
    expect(view.state()).toMatchObject({ galactic: 'v404-cygni', hole: 'v404-cygni' });
    // Once: a later refresh of the same load does not take them back there again.
    view.go({ galactic: null, hole: null });
    view.ends('loaded');
    expect(view.state()).toMatchObject({ galactic: null, hole: null });
  });

  it('Given the file fails again, Then what was asked for is still kept for the next Try again', () => {
    const view = setUp('gaia-bh27');
    view.ends('failed');
    view.ends('failed');
    view.ends('loaded');
    expect(view.state()).toMatchObject({ galactic: 'gaia-bh27', hole: null });
  });

  it('Given the reader went on to something else meanwhile, When the file comes, Then they are left there', () => {
    const view = setUp('v404-cygni');
    view.ends('failed');
    view.go({ galactic: 'perseus' });
    view.ends('loaded');
    expect(view.state()).toMatchObject({ galactic: 'perseus', hole: null });
  });

  it('Given one the Galaxy places itself, When the file fails, Then it stays picked, and only its close-up is let go of until the file comes', () => {
    const view = setUp('cygnus-x1', 'cygnus-x1');
    view.ends('failed');
    expect(view.state()).toMatchObject({ galactic: 'cygnus-x1', hole: null });
    // The camera is at it already.
    expect(view.place).not.toHaveBeenCalled();
    view.ends('loaded');
    expect(view.state()).toMatchObject({ galactic: 'cygnus-x1', hole: 'cygnus-x1' });
  });

  it('Given nothing of the file’s was asked for, When it fails or comes, Then the view is left as it is', () => {
    for (const galactic of [null, 'perseus', 'cygnus-x1']) {
      const view = setUp(galactic);
      view.ends('failed');
      view.ends('loaded');
      expect(view.change).not.toHaveBeenCalled();
    }
  });

  it('Given the file is still on its way, Then nothing is let go of', () => {
    const view = setUp('v404-cygni');
    view.ends('loading');
    expect(view.change).not.toHaveBeenCalled();
  });

  it('Given the file failed, When another of the file’s is picked, Then it is asked for again, once, as Try again would', () => {
    const view = setUp(null);
    view.ends('failed');
    view.go({ galactic: 'gaia-bh27' });
    view.go({ galactic: 'gaia-bh27' });
    expect(view.retry).toHaveBeenCalledTimes(1);
    // Not for an arm, nor for one the Galaxy places itself.
    view.go({ galactic: 'perseus' });
    view.go({ galactic: 'cygnus-x1' });
    expect(view.retry).toHaveBeenCalledTimes(1);
  });

  it('Given the file is here, When one is picked, Then nothing is asked for again', () => {
    const view = setUp(null);
    view.ends('loaded');
    view.go({ galactic: 'gaia-bh27' });
    expect(view.retry).not.toHaveBeenCalled();
  });
});
