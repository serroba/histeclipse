import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { countryBalances } from './countryBalances';

function serve(url: string) {
  return Promise.resolve(
    new Response(readFileSync('e2e/fixtures/energy/' + (url.split('/').at(-1) ?? ''), 'utf8')),
  );
}

it('loads only requested areas, shares the verified release index and retries a failed index', async () => {
  const request = vi.fn(serve).mockResolvedValueOnce(new Response('', { status: 503 }));
  const read = countryBalances(request);
  expect(request).not.toHaveBeenCalled();
  await expect(read('208')).rejects.toThrow('Cannot read');
  const [a, b] = await Promise.all([read('208'), read('426')]);
  expect(a).toMatchObject({ area: '208', first: 1990 });
  expect(b).toMatchObject({ area: '426', first: 1990 });
  expect(request.mock.calls.map(([url]) => url.split('/').at(-1))).toEqual([
    'manifest.json',
    'manifest.json',
    '208.json',
    '426.json',
  ]);
  await expect(read('999')).rejects.toThrow('Missing dataset');
  expect(request).toHaveBeenCalledTimes(4);
});
