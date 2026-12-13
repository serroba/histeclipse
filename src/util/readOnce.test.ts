import { describe, expect, it, vi } from 'vitest';

import { readOnce } from './readOnce';

describe('a file read when first asked for (#1656, #1657)', () => {
  it('reads it once, and again only after a failure', async () => {
    const file = { kept: true };
    const load = vi
      .fn<() => Promise<typeof file>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(file);
    const read = readOnce(load);
    await expect(read()).rejects.toThrow('offline');
    await expect(read()).resolves.toBe(file);
    await expect(read()).resolves.toBe(file);
    expect(load).toHaveBeenCalledTimes(2);
  });
});
