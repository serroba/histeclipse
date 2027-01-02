// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { pickedZoom, wayInTo } from './pickedZoom';

afterEach(() => {
  document.body.replaceChildren();
});

/** The sky's canvas with a name on it and a card beside it, and something picked. */
function setup() {
  const container = document.createElement('div');
  container.innerHTML =
    '<canvas></canvas><div class="outside-sky"><canvas></canvas><button>TON 618</button>' +
    '<section class="sky-notes"><p>Card</p></section></div>';
  document.body.append(container);
  const map = vi.fn();
  container.addEventListener('wheel', map);
  container.addEventListener('pointermove', map);
  let plus: () => boolean = () => false;
  const offer = pickedZoom(container, {
    setWayIn(go) {
      plus = go;
    },
  });
  const way = vi.fn();
  const on = (selector: string): Element => {
    const found = container.querySelector(selector);
    if (found === null) throw new Error(`no ${selector}`);
    return found;
  };
  const wheel = (deltaY: number, selector = 'canvas') => {
    const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
    on(selector).dispatchEvent(event);
    return event.defaultPrevented;
  };
  const touch = (type: string, gap: number | null, selector = 'canvas') => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    const touches = gap === null ? [] : [0, gap].map((clientX) => ({ clientX, clientY: 0 }));
    on(selector).dispatchEvent(Object.assign(event, { touches }));
    return event.defaultPrevented;
  };
  const finger = () =>
    on('canvas').dispatchEvent(
      new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch' }),
    );
  return { offer, way, map, wheel, touch, finger, plus: () => plus() };
}

describe('zooming in with something picked', () => {
  it('goes to it on the first turn of the wheel, and leaves the next to the map', () => {
    const { offer, way, map, wheel } = setup();
    offer(way);
    expect(wheel(-100)).toBe(true);
    expect(way).toHaveBeenCalledOnce();
    expect(map).not.toHaveBeenCalled();
    expect(wheel(-100)).toBe(false);
    expect(way).toHaveBeenCalledOnce();
    expect(map).toHaveBeenCalledOnce();
  });

  it('goes to it from a name on the sky too, but not from the card, which scrolls', () => {
    const { offer, way, wheel } = setup();
    offer(way);
    expect(wheel(-100, 'p')).toBe(false);
    expect(way).not.toHaveBeenCalled();
    expect(wheel(-100, 'button')).toBe(true);
    expect(way).toHaveBeenCalledOnce();
  });

  it('passes on to the map a wheel turned over a name, which lies over it', () => {
    const { offer, way, map, wheel } = setup();
    const canvas = vi.fn();
    document.querySelector('canvas')?.addEventListener('wheel', canvas);
    offer(way);
    expect(wheel(100, 'button')).toBe(true);
    expect(canvas).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ deltaY: 100 }));
    expect(way).not.toHaveBeenCalled();
    map.mockClear();
    expect(wheel(100, 'p')).toBe(false);
    expect(canvas).toHaveBeenCalledOnce();
  });

  it('leaves the map zooming out, and zooming in with nothing picked', () => {
    const { offer, way, map, wheel, plus } = setup();
    expect(wheel(-100)).toBe(false);
    expect(plus()).toBe(false);
    offer(way);
    expect(wheel(100)).toBe(false);
    offer(null);
    expect(wheel(-100)).toBe(false);
    expect(way).not.toHaveBeenCalled();
    expect(map).toHaveBeenCalledTimes(3);
  });

  it('goes to it as two fingers part, which no longer move the map until they are lifted', () => {
    const { offer, way, map, touch, finger } = setup();
    offer(way);
    touch('touchstart', 100);
    expect(touch('touchmove', 104)).toBe(false);
    finger();
    expect(map).toHaveBeenCalledOnce();
    expect(touch('touchmove', 120)).toBe(true);
    expect(way).toHaveBeenCalledOnce();
    expect(touch('touchmove', 200)).toBe(true);
    finger();
    expect(way).toHaveBeenCalledOnce();
    expect(map).toHaveBeenCalledOnce();
    touch('touchend', null);
    finger();
    expect(map).toHaveBeenCalledTimes(2);
  });

  it('leaves two fingers that close, or that part over the card or with nothing picked', () => {
    const { offer, way, touch } = setup();
    touch('touchstart', 100);
    expect(touch('touchmove', 200)).toBe(false);
    touch('touchend', null);
    offer(way);
    touch('touchstart', 100);
    expect(touch('touchmove', 50)).toBe(false);
    touch('touchcancel', null);
    touch('touchstart', 100, 'p');
    expect(touch('touchmove', 200, 'p')).toBe(false);
    expect(way).not.toHaveBeenCalled();
  });

  it('goes to it on the ruler’s +', () => {
    const { offer, way, plus } = setup();
    offer(way);
    expect(plus()).toBe(true);
    expect(way).toHaveBeenCalledOnce();
    expect(plus()).toBe(false);
  });
});

describe('the way in to what is picked', () => {
  const ways = () => ({ famous: vi.fn(), galaxy: vi.fn() });

  it('is to a famous object, or a nearby galaxy', () => {
    const { famous, galaxy } = ways();
    wayInTo('famous-ton-618', famous, galaxy)?.();
    expect(famous).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: 'ton-618' }));
    wayInTo('galaxy-m87', famous, galaxy)?.();
    expect(galaxy).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: 'm87' }));
  });

  it('is none for nothing, a survey’s galaxy, or one seen only from about Earth', () => {
    const { famous, galaxy } = ways();
    for (const key of [null, 'desi-4-2-39627854840859337', 'galaxy-lmc', 'galaxy-nowhere'])
      expect(wayInTo(key, famous, galaxy)).toBeNull();
  });
});
