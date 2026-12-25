// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { createRadiocarbonStrip } from './radiocarbonStrip';

describe('what the carbon-14 curve leads to', () => {
  it('Given the curve, When the reader asks where carbon-14 is made, Then it is shown, and the button says whether it is (#2245)', () => {
    const onMade = vi.fn();
    const strip = createRadiocarbonStrip(undefined, undefined, onMade);
    const button = strip.root.querySelector('button');
    expect(button?.textContent).toBe('Where is it made?');
    expect(button?.getAttribute('aria-pressed')).toBe('false');
    button?.click();
    expect(onMade).toHaveBeenCalledOnce();
    strip.setMade(true);
    expect(button?.getAttribute('aria-pressed')).toBe('true');
  });

  it('Given nothing to lead to, Then it offers no buttons', () => {
    expect(createRadiocarbonStrip().root.querySelector('button')).toBeNull();
  });
});
