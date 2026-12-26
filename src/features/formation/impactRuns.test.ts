import { deflateSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SMALL, writeRun } from './impactRun.fixture';

/** The module afresh, its loads not yet asked for. */
async function fresh() {
  vi.resetModules();
  return (await import('./impactRuns')).impactRunOf;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the simulated impacts, fetched', () => {
  it('unpacks a scenario’s run, asked for once', async () => {
    const fetched = vi.fn(() =>
      Promise.resolve(new Response(deflateSync(new Uint8Array(writeRun(SMALL))))),
    );
    vi.stubGlobal('fetch', fetched);
    const impactRunOf = await fresh();
    const [run, again] = await Promise.all([impactRunOf('canonical'), impactRunOf('canonical')]);
    expect(run?.count).toBe(3);
    expect(again).toBe(run);
    expect(fetched).toHaveBeenCalledTimes(1);
  });

  it('has none for a scenario not simulated', async () => {
    const fetched = vi.fn();
    vi.stubGlobal('fetch', fetched);
    const impactRunOf = await fresh();
    expect(await impactRunOf('synestia')).toBeNull();
    expect(fetched).not.toHaveBeenCalled();
  });

  it('gives none when it fails, leaving the illustration, and asks again next time', async () => {
    const fetched = vi.fn(() => Promise.resolve(new Response(null, { status: 404 })));
    vi.stubGlobal('fetch', fetched);
    const impactRunOf = await fresh();
    expect(await impactRunOf('canonical')).toBeNull();
    expect(await impactRunOf('canonical')).toBeNull();
    expect(fetched).toHaveBeenCalledTimes(2);
  });
});
