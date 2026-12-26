import * as v from 'valibot';
import { describe, expect, it, vi } from 'vitest';

import { getJson, retryingFetch } from './fetchJson';

const answer = (status: number): Response => new Response('{}', { status });

describe('a data file asked once more after a server error', () => {
  it('Given a 503, Then it is asked again past the browser’s copy, and that answer kept', async () => {
    const raw = vi.fn().mockResolvedValueOnce(answer(503)).mockResolvedValueOnce(answer(200));
    const response = await retryingFetch(raw)('data/solar/index.json');
    expect(response.status).toBe(200);
    expect(raw.mock.calls).toEqual([
      ['data/solar/index.json'],
      ['data/solar/index.json', { cache: 'reload' }],
    ]);
  });

  it('Given a success or a 404, Then it is not asked again', async () => {
    for (const status of [200, 404]) {
      const raw = vi.fn().mockResolvedValue(answer(status));
      expect((await retryingFetch(raw)('a.json')).status).toBe(status);
      expect(raw).toHaveBeenCalledOnce();
    }
  });
});

describe('a data file whose copy in the browser is older than the code', () => {
  const Holes = v.object({ constellation: v.string() });
  const json = (body: unknown) => () => Promise.resolve(Response.json(body));

  it('Given an old copy, Then the server’s is asked for and used', async () => {
    const raw = vi
      .fn()
      .mockImplementationOnce(json({}))
      .mockImplementationOnce(json({ constellation: 'Cygnus' }));
    await expect(getJson(retryingFetch(raw), 'holes.json', Holes)).resolves.toEqual({
      constellation: 'Cygnus',
    });
    expect(raw.mock.calls).toEqual([['holes.json'], ['holes.json', { cache: 'reload' }]]);
  });

  it('Given a file that fits, Then it is asked for once', async () => {
    const raw = vi.fn(json({ constellation: 'Cygnus' }));
    await getJson(retryingFetch(raw), 'holes.json', Holes);
    expect(raw).toHaveBeenCalledOnce();
  });

  it('Given one that does not fit even from the server, Then it says so, asking no more', async () => {
    const raw = vi.fn(json({}));
    await expect(getJson(retryingFetch(raw), 'holes.json', Holes)).rejects.toThrow(
      'holes.json does not match the catalog schema at constellation',
    );
    expect(raw).toHaveBeenCalledTimes(2);
  });
});
