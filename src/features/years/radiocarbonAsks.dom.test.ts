// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { radiocarbonAsks } from './radiocarbonAsks';

describe('what the carbon-14 curve leads to', () => {
  it('Given the curve, When the reader asks where carbon-14 is made, Then it is asked for, and the button says whether it shows (#2245)', () => {
    const [onMade, onDate] = [vi.fn(), vi.fn()];
    const asks = radiocarbonAsks(onMade, onDate);
    const [made, dated] = asks.root.querySelectorAll('button');
    expect(made?.textContent).toBe('Where is it made?');
    expect(made?.getAttribute('aria-pressed')).toBe('false');
    made?.click();
    expect(onMade).toHaveBeenCalledOnce();
    expect(onDate).not.toHaveBeenCalled();
    asks.setMade(true);
    expect(made?.getAttribute('aria-pressed')).toBe('true');
    expect(dated?.textContent).toBe('How was this dated?');
    // Only the one that stays down says whether it is.
    expect(dated?.hasAttribute('aria-pressed')).toBe(false);
    dated?.click();
    expect(onDate).toHaveBeenCalledOnce();
  });
});
