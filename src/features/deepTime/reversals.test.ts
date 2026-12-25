import { readFileSync } from 'node:fs';

import { expect, it, vi } from 'vitest';

import { reversals } from './reversals';

const text = readFileSync('public/data/polarity.json', 'utf8');

it('Given deep time shown again and again, Then the reversals are asked for once, and again only after failing', async () => {
  const fetchJson = vi
    .fn<() => Promise<Response>>()
    .mockRejectedValueOnce(new Error('offline'))
    .mockImplementation(() => Promise.resolve(new Response(text)));
  const [notify, ready] = [vi.fn(), vi.fn()];
  const magnetic = reversals({ base: '/', fetchJson, notify }, ready);
  magnetic.want();
  magnetic.want();
  expect(fetchJson).toHaveBeenCalledOnce();
  await vi.waitFor(() => {
    expect(notify).toHaveBeenCalledWith('Could not load the magnetic reversals: offline');
  });
  expect(magnetic.loaded()).toBeNull();
  magnetic.want();
  await vi.waitFor(() => {
    expect(ready).toHaveBeenCalledOnce();
  });
  expect(magnetic.loaded()).not.toBeNull();
  magnetic.want();
  expect(fetchJson).toHaveBeenCalledTimes(2);
});
