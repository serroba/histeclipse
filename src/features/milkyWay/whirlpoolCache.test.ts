import { expect, it, vi } from 'vitest';
import { cachedWhirlpool } from './whirlpoolCache';

it('reuses one matching build, replacing it when the picture, place or recipe changes', async () => {
  const build = vi.fn(() => Promise.resolve([]));
  const access = vi.fn(() => Promise.resolve({ key: 'known', bodies: [] }));
  await cachedWhirlpool('known', build, access);
  expect(build).not.toHaveBeenCalled();
  await cachedWhirlpool('new', build, access);
  expect(build).toHaveBeenCalledOnce();
  expect(access).toHaveBeenLastCalledWith({ key: 'new', bodies: [] });
});

it('can still show the model if the browser refuses persistent storage', async () => {
  const build = vi.fn(() => Promise.resolve([]));
  await expect(cachedWhirlpool('known', build)).resolves.toEqual([]);
  expect(build).toHaveBeenCalledOnce();
});

it('persists the prepared maps, closes both transactions and reads them back on the next visit', async () => {
  const put = vi.fn();
  const close = vi.fn();
  const createObjectStore = vi.fn();
  const transaction = vi.fn(() => {
    const tx = {
      objectStore: () => ({ get: () => ({ result: put.mock.lastCall?.[0] as unknown }), put }),
      oncomplete: () => undefined,
    };
    queueMicrotask(() => {
      tx.oncomplete();
    });
    return tx;
  });
  const open = vi.fn(() => {
    const request = {
      result: { createObjectStore, transaction, close },
      onupgradeneeded: () => undefined,
      onsuccess: () => undefined,
    };
    queueMicrotask(() => {
      if (!createObjectStore.mock.calls.length) request.onupgradeneeded();
      request.onsuccess();
    });
    return request;
  });
  vi.stubGlobal('indexedDB', { open });
  try {
    const build = vi.fn(() => Promise.resolve([]));
    await cachedWhirlpool('one', build);
    await cachedWhirlpool('one', build);
    expect(createObjectStore).toHaveBeenCalledExactlyOnceWith('volume');
    expect(put).toHaveBeenCalledExactlyOnceWith({ key: 'one', bodies: [] }, 'm51');
    expect(build).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledTimes(3);
  } finally {
    vi.unstubAllGlobals();
  }
});
