import { afterEach, describe, expect, it, vi } from 'vitest';

import { openMineOutlines } from '../../../data/mineOutlines';
import type { FeatureContext } from '../../feature';
import { mineOutlines } from './outlines';
import { testSquare } from './testLand';

vi.mock('../../../data/mineOutlines', () => ({ openMineOutlines: vi.fn() }));

afterEach(() => {
  vi.clearAllMocks();
});

function mounted(read = vi.fn((name: string) => Promise.resolve(testSquare(name)))) {
  vi.mocked(openMineOutlines).mockResolvedValue({ has: (name) => name !== 's60w180', read });
  const update = vi.fn();
  const refresh = vi.fn();
  const notify = vi.fn();
  const context = {
    globe: { addLayer: () => ({ update }) },
    refresh,
    notify,
  } as unknown as FeatureContext;
  return { outlines: mineOutlines(context), read, update, refresh, notify };
}
const refreshed = (refresh: ReturnType<typeof vi.fn>, times: number): Promise<void> =>
  vi.waitFor(() => {
    expect(refresh).toHaveBeenCalledTimes(times);
  });

describe('fetching the largest mines’ outlines (#2078)', () => {
  it('asks for nothing from afar, nor before the record starts', () => {
    const { outlines, update } = mounted();
    outlines.show([], 8);
    outlines.show(['s40w080'], 0);
    expect(update.mock.calls).toEqual([[null], [null]]);
    expect(openMineOutlines).not.toHaveBeenCalled();
    expect(outlines.loads()).toEqual([]);
  });

  it('asks for each square in view once, and never for one with no mine', async () => {
    const { outlines, read, update, refresh } = mounted();
    const seen = ['s40w080', 's60w180'];
    outlines.show(seen, 8);
    expect(update).toHaveBeenLastCalledWith({ squares: [], over: 8 });
    expect(outlines.loads()).toHaveLength(1);
    await refreshed(refresh, 1);
    outlines.show(seen, 8);
    await refreshed(refresh, 2);
    outlines.show(seen, 8);
    outlines.show([], 8);
    outlines.show(seen, 4);
    expect(update).toHaveBeenLastCalledWith({ squares: [testSquare('s40w080')], over: 4 });
    expect(read.mock.calls).toEqual([['s40w080']]);
    expect(openMineOutlines).toHaveBeenCalledOnce();
  });

  it('says a square failed, and leaves Try again to the reader', async () => {
    const read = vi.fn(() => Promise.reject(new Error('offline')));
    const { outlines, refresh, notify } = mounted(read);
    outlines.show(['s40w080'], 8);
    await refreshed(refresh, 1);
    outlines.show(['s40w080'], 8);
    await refreshed(refresh, 2);
    outlines.show(['s40w080'], 8);
    expect(read).toHaveBeenCalledOnce();
    expect(notify).toHaveBeenCalledWith('Could not load the mines’ outlines: offline');
    expect(outlines.loads().map((load) => load.report(true)?.state)).toEqual([undefined, 'failed']);
  });
});
