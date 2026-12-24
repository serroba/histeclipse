import { describe, expect, it, vi } from 'vitest';

import { standBack } from './standBack';

describe('the camera stepping back for the halo (#2186)', () => {
  it('stays where the halo fits, and steps back once where it does not', () => {
    const zoomTo = vi.fn();
    const back = standBack(zoomTo);
    back.at(4.5);
    back.wants(1);
    expect(zoomTo).not.toHaveBeenCalled();
    back.wants(1.6);
    // Asked at every frame while it glides there: it is told once.
    back.at(5.5);
    back.wants(1.6);
    expect(zoomTo).toHaveBeenCalledExactlyOnceWith(4.5 * 1.6);
    // The window grows, and it fits from the usual distance again.
    back.at(7.2);
    back.wants(1);
    expect(zoomTo).toHaveBeenLastCalledWith(4.5);
  });

  it('leaves a distance the reader chose, before or after, even once the layer is off', () => {
    const zoomTo = vi.fn();
    const back = standBack(zoomTo);
    back.at(3);
    back.wants(1.6);
    expect(zoomTo).not.toHaveBeenCalled();
    back.at(4.5);
    back.wants(1.6);
    back.at(5);
    back.wants(2);
    back.off(5);
    expect(zoomTo).toHaveBeenCalledOnce();
  });

  it('returns to the usual distance with the layer off, from where it had stepped to', () => {
    const zoomTo = vi.fn();
    const back = standBack(zoomTo);
    back.off(4.5);
    expect(zoomTo).not.toHaveBeenCalled();
    back.at(4.5);
    back.wants(1.9);
    // A link rounds the distance.
    back.off(8.55);
    expect(zoomTo).toHaveBeenLastCalledWith(4.5);
    back.off(8.55);
    expect(zoomTo).toHaveBeenCalledTimes(2);
  });
});
