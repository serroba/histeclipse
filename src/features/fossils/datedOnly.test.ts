import { describe, expect, it, vi } from 'vitest';

import { onlyDatedFossils } from './datedOnly';

describe('fossils with one dating method picked (#1485)', () => {
  it('Given no method, Then every fossil, and nothing more said', () => {
    expect(onlyDatedFossils(null, vi.fn())).toEqual({ hidden: false, note: [] });
  });

  it('Given fossils in their layers, Then every fossil, said so, and the way back', () => {
    const show = vi.fn();
    const shown = onlyDatedFossils('biostratigraphy', show);
    expect(shown.hidden).toBe(false);
    expect(shown.note[0]).toBe(
      ' Every fossil is dated by the rock it lay in (fossils in their layers). ',
    );
    const every = shown.note[1];
    if (typeof every !== 'object' || !('run' in every)) throw new Error('expected a link');
    expect(every.text).toBe('Show every fossil');
    every.run();
    expect(show).toHaveBeenCalledWith(null);
  });

  it('Given any other method, Then none, and why', () => {
    const shown = onlyDatedFossils('u-th', vi.fn());
    expect(shown.hidden).toBe(true);
    expect(shown.note[0]).toBe(
      ' None of the fossils is dated by Uranium-series (U–Th): each is dated by the rock it lay in (fossils in their layers). ',
    );
  });
});
