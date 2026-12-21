// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { DESKTOP_TILES } from '../../globe/tileLimits';
import { defaultViewState, type ViewState } from '../../state/viewState';
import { enterAtSurface } from './surfaceZoom';

function atGlobe() {
  const canvas = document.createElement('canvas');
  const initial = defaultViewState(new Date());
  const close = { ...initial, camera: { ...initial.camera, distance: 1.008 } };
  let state: ViewState = close;
  const enter = vi.fn();
  enterAtSurface({ canvas, tileLimits: DESKTOP_TILES }, () => state, enter);
  function wheel(deltaY: number, init: WheelEventInit = {}, time = 1) {
    const event = new WheelEvent('wheel', { cancelable: true, deltaY, ...init });
    // happy-dom drops keyboard modifiers from WheelEventInit.
    Object.defineProperties(event, {
      timeStamp: { value: time },
      ctrlKey: { value: init.ctrlKey ?? false },
    });
    canvas.dispatchEvent(event);
    return event.defaultPrevented;
  }
  function touch(type: string, id: number, x: number, pointerType = 'touch') {
    canvas.dispatchEvent(
      new PointerEvent('pointer' + type, { pointerId: id, clientX: x, pointerType }),
    );
  }
  return {
    enter,
    wheel,
    touch,
    set: (changes: Partial<ViewState>) => {
      state = { ...close, ...changes };
    },
    initial,
  };
}

describe('zooming past the surface', () => {
  it('waits for sustained inward input on Earth only', () => {
    const { enter, wheel, set, initial } = atGlobe();
    for (const changes of [
      initial,
      { focus: 'moon' },
      { interior: 'whole' },
      { mode: 'sky' },
      { projection: 'map' },
    ] as const) {
      set(changes);
      expect(wheel(-120)).toBe(false);
    }
    set({});
    expect(wheel(-39)).toBe(false);
    expect(wheel(-10, {}, 500)).toBe(false);
    expect(wheel(20)).toBe(false);
    expect(wheel(-35)).toBe(false);
    expect(enter).not.toHaveBeenCalled();
    expect(wheel(-12)).toBe(true);
    expect(wheel(-5, { ctrlKey: true })).toBe(true);
    expect(wheel(-3, { deltaMode: 1 })).toBe(true);
    expect(wheel(-1, { deltaMode: 2 })).toBe(true);
    expect(enter).toHaveBeenCalledTimes(4);
  });

  it('finishes a two-finger spread before crossing, ignoring pans and cancelled pinches', () => {
    const { touch, enter, set, initial } = atGlobe();
    touch('down', 3, 25, 'mouse');
    touch('move', 3, 125);
    touch('up', 3, 125);
    touch('down', 1, 0);
    touch('move', 1, 10);
    touch('down', 2, 100);
    touch('move', 1, -70);
    touch('cancel', 2, 100);
    touch('up', 1, -70);
    for (const width of [90, 110, 150]) {
      touch('down', 1, 0);
      touch('down', 2, 100);
      touch('move', 2, width);
      touch('move', 1, 0);
      touch('up', 2, width);
      expect(enter).not.toHaveBeenCalled();
      touch('up', 1, 0);
    }
    expect(enter).toHaveBeenCalledOnce();
    set(initial);
    touch('down', 1, 0);
    touch('down', 2, 100);
    touch('move', 2, 160);
    touch('up', 1, 0);
    touch('up', 2, 160);
    expect(enter).toHaveBeenCalledOnce();
  });
});
