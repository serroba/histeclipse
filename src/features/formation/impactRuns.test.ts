import { afterEach, describe, expect, it, vi } from 'vitest';

import { SMALL, writeRun } from './impactRun.fixture';

/** The module afresh, its loads not yet asked for, its file loaded by `load`. */
async function fresh(load: () => Promise<ArrayBuffer>) {
  vi.resetModules();
  vi.doMock('../../data/moonImpact', () => ({ loadMoonImpact: load }));
  return import('./impactRuns');
}

afterEach(() => {
  vi.doUnmock('../../data/moonImpact');
});

describe('the simulated impacts, fetched', () => {
  it('reads a scenario’s run, asked for once', async () => {
    const load = vi.fn(() => Promise.resolve(writeRun(SMALL)));
    const { impactRunOf, isSimulated } = await fresh(load);
    const [run, again] = await Promise.all([impactRunOf('canonical'), impactRunOf('canonical')]);
    expect(isSimulated('canonical')).toBe(true);
    expect(run?.count).toBe(3);
    expect(again).toBe(run);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('has none for a scenario not simulated', async () => {
    const load = vi.fn(() => Promise.resolve(writeRun(SMALL)));
    const { impactRunOf, isSimulated } = await fresh(load);
    expect(isSimulated('synestia')).toBe(false);
    expect(await impactRunOf('synestia')).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });

  it('gives none when it fails, leaving the illustration, and asks again next time', async () => {
    const load = vi.fn(() => Promise.reject(new Error('gone')));
    const { impactRunOf } = await fresh(load);
    expect(await impactRunOf('canonical')).toBeNull();
    expect(await impactRunOf('canonical')).toBeNull();
    expect(load).toHaveBeenCalledTimes(2);
  });
});
