// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import type { BuildReply } from './galaxyBuild';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('answers each message it is sent, posting the reply back', async () => {
  const posted = vi.fn<(reply: BuildReply, options: StructuredSerializeOptions) => void>();
  vi.stubGlobal('postMessage', posted);
  await import('./galaxyBuild.worker');
  dispatchEvent(
    new MessageEvent('message', {
      data: {
        id: 'm31',
        pixels: { width: 1, height: 1, rgba: new Uint8ClampedArray(4) },
        place: { centre: [1, 0, 0], right: [0, 1, 0], up: [0, 0, 1] },
        galaxy: { ra: 0, dec: 0, distanceMly: 1, positionAngle: null },
      },
    }),
  );
  await vi.waitFor(() => {
    expect(posted).toHaveBeenCalledOnce();
  });
  expect(posted).toHaveBeenCalledWith({ error: 'No body for m31' }, { transfer: [] });
});

it('closes the worker bitmap and requests page decoding if 2D canvas is unavailable', async () => {
  const posted = vi.fn();
  const close = vi.fn();
  vi.stubGlobal('postMessage', posted);
  vi.stubGlobal('isSecureContext', false);
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, blob: () => new Blob() }));
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 1, height: 1, close }));
  vi.stubGlobal(
    'OffscreenCanvas',
    class {
      getContext() {
        return null;
      }
    },
  );
  await import('./galaxyBuild.worker');
  dispatchEvent(new MessageEvent('message', { data: { id: 'm51', url: '/m51.webp' } }));
  await vi.waitFor(() => {
    expect(posted).toHaveBeenCalledWith({ error: 'Worker decode unavailable' });
  });
  expect(close).toHaveBeenCalledOnce();
});

it('reports a missing mosaic before trying to decode it', async () => {
  const post = vi.fn();
  const bitmap = vi.fn();
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
  vi.stubGlobal('postMessage', post);
  vi.stubGlobal('createImageBitmap', bitmap);
  await import('./galaxyBuild.worker');
  dispatchEvent(new MessageEvent('message', { data: { id: 'm51', url: '/missing.webp' } }));
  await vi.waitFor(() => {
    expect(post).toHaveBeenCalledWith({ error: 'No Whirlpool mosaic' });
  });
  expect(bitmap).not.toHaveBeenCalled();
});

it('checks the source bytes before decoding and passes on a recipe failure', async () => {
  const post = vi.fn();
  const close = vi.fn();
  const digest = vi.fn().mockResolvedValue(new ArrayBuffer(32));
  const bytes = new ArrayBuffer(16);
  const getImageData = vi.fn(() => ({ data: new Uint8ClampedArray(4) }));
  vi.stubGlobal('postMessage', post);
  vi.stubGlobal('isSecureContext', true);
  vi.stubGlobal('crypto', { subtle: { digest } });
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: true, blob: () => ({ arrayBuffer: () => bytes }) }),
  );
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 1, height: 1, close }));
  vi.stubGlobal(
    'OffscreenCanvas',
    class {
      getContext() {
        return { drawImage: vi.fn(), getImageData };
      }
    },
  );
  await import('./galaxyBuild.worker');
  dispatchEvent(new MessageEvent('message', { data: { id: 'missing', url: '/m51.webp' } }));
  await vi.waitFor(() => {
    expect(post).toHaveBeenCalledWith({ error: 'No body for missing' });
  });
  expect(digest).toHaveBeenCalledWith('SHA-256', bytes);
  expect(getImageData).toHaveBeenCalledWith(0, 0, 1, 1);
  expect(close).toHaveBeenCalledOnce();
});
