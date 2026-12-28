// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { element } from '../../ui/dom';
import { AGE_TAIL, keepAgeFitted, sizeThatFits } from './ageFit';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the size at which the universe’s age fits its line (#2336)', () => {
  it('is the largest that leaves the line’s end clear', () => {
    // Inter: 221.7px wide at 12px and 374.8px at 22px, in the 319px of a 409px phone.
    expect(sizeThatFits(319, 221.7, 374.8)).toBe(18);
  });

  it('is the header’s own size where there is room for it', () => {
    expect(sizeThatFits(600, 221.7, 374.8)).toBe(22);
  });

  it('is two lines’ size in a font too wide to read on one', () => {
    expect(sizeThatFits(268, 290, 520)).toBe(15);
  });

  it('is none before anything is laid out', () => {
    expect(sizeThatFits(319, 0, 0)).toBeNull();
    expect(sizeThatFits(0, 221.7, 374.8)).toBeNull();
  });
});

/** A line `wide` across with the arrow's 40px at its end, and what runs when its size changes. */
function setup(phone: boolean, wide: number) {
  const resized: (() => void)[] = [];
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resized.push(callback);
      }
      observe = vi.fn();
    },
  );
  const media = { matches: phone } as unknown as MediaQueryList;
  vi.spyOn(window, 'matchMedia').mockReturnValue(media);
  const line = element('p', {}, element('strong', {}, '1.0 billion years'), AGE_TAIL);
  line.style.paddingRight = '40px';
  let width = wide;
  Object.defineProperty(line, 'clientWidth', { get: () => width });
  // A font whose line is 38px and 15.3 times its size long, as Inter's is.
  const measured = vi
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLElement) {
      return { width: 38 + 15.3 * parseFloat(this.style.fontSize) } as DOMRect;
    });
  document.body.replaceChildren(line);
  keepAgeFitted(line);
  return {
    line,
    measured,
    size: () => line.style.getPropertyValue('--age-size'),
    resize: (next = width): void => {
      width = next;
      for (const run of resized) run();
    },
  };
}

describe('the universe’s age kept on one line of a phone (#2336)', () => {
  it('is measured in the line’s own font, and leaves nothing behind', () => {
    const { line, size, resize } = setup(true, 359);
    resize();
    expect(size()).toBe('18.1px');
    expect(line.querySelector('.hud-cosmic-age-probe')).toBeNull();
    expect(line.textContent).toBe(`1.0 billion years${AGE_TAIL}`);
  });

  it('is measured again only when the room changes', () => {
    const { measured, size, resize } = setup(true, 359);
    resize();
    resize();
    expect(measured).toHaveBeenCalledTimes(2);
    resize(310);
    expect(measured).toHaveBeenCalledTimes(4);
    expect(size()).toBe('14.9px');
  });

  it('is left alone on a wide screen', () => {
    const { measured, size, resize } = setup(false, 359);
    resize();
    expect(measured).not.toHaveBeenCalled();
    expect(size()).toBe('');
  });

  it('waits for a layout to measure', () => {
    const { measured, size, resize } = setup(true, 359);
    measured.mockReturnValue({ width: 0 } as DOMRect);
    resize();
    expect(size()).toBe('');
    measured.mockImplementation(function (this: HTMLElement) {
      return { width: 38 + 15.3 * parseFloat(this.style.fontSize) } as DOMRect;
    });
    resize();
    expect(size()).toBe('18.1px');
  });
});
